import { useCallback, useMemo } from "react";
import { buildReviewDraftScopeKey, useSetDiffModeOverride } from "@/review";
import {
  buildBaseRefOverrideKey,
  useBaseRefOverride,
  useSetBaseRefOverride,
} from "@/git/base-ref-override-store";

interface UseDiffBaseRefInput {
  serverId: string;
  workspaceId?: string | null;
  cwd: string;
  // The daemon-resolved default branch (origin/HEAD, then main/master); used when no override.
  defaultBaseRef: string | undefined;
  hasUncommittedChanges: boolean;
  ignoreWhitespace: boolean;
}

interface UseDiffBaseRefResult {
  // The base ref the diff actually compares against.
  effectiveBaseRef: string | undefined;
  // The active override branch, or null when tracking the daemon default.
  selectedBaseRef: string | null;
  // Choose a base branch, or pass null to clear the override and track the default.
  selectBaseRef: (nextBaseRef: string | null) => void;
}

// Owns the per-checkout base-ref override that backs the diff's base-branch picker, and pins the
// diff mode to "base" whenever a base is chosen. Kept out of the diff pane so its branchy bits
// (the override fallbacks and mode-pinning) don't inflate that component's complexity.
export function useDiffBaseRef({
  serverId,
  workspaceId,
  cwd,
  defaultBaseRef,
  hasUncommittedChanges,
  ignoreWhitespace,
}: UseDiffBaseRefInput): UseDiffBaseRefResult {
  const overrideKey = useMemo(() => buildBaseRefOverrideKey({ serverId, cwd }), [cwd, serverId]);
  const override = useBaseRefOverride(overrideKey);
  const setBaseRefOverride = useSetBaseRefOverride();
  const setDiffModeOverride = useSetDiffModeOverride();

  const selectBaseRef = useCallback(
    (nextBaseRef: string | null) => {
      setBaseRefOverride({ scopeKey: overrideKey, baseRef: nextBaseRef });
      // Choosing a base means "show committed work against it". The base ref is part of the
      // review scope key, so this moves us to a fresh scope with no mode override — pin that
      // scope to "base" now, else a dirty checkout would default back to "uncommitted".
      const nextScopeKey = buildReviewDraftScopeKey({
        serverId,
        workspaceId,
        cwd,
        baseRef: nextBaseRef ?? defaultBaseRef,
        ignoreWhitespace,
      });
      setDiffModeOverride({
        scopeKey: nextScopeKey,
        override: { serverId, cwd, mode: "base", isDirtyAtSelection: hasUncommittedChanges },
      });
    },
    [
      cwd,
      defaultBaseRef,
      hasUncommittedChanges,
      ignoreWhitespace,
      overrideKey,
      serverId,
      setBaseRefOverride,
      setDiffModeOverride,
      workspaceId,
    ],
  );

  return {
    effectiveBaseRef: override ?? defaultBaseRef,
    selectedBaseRef: override ?? null,
    selectBaseRef,
  };
}
