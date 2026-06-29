import { useMemo } from "react";
import { create } from "zustand";

// The base ref the diff compares against when no override is set comes from the daemon-resolved
// default branch (origin/HEAD, then main/master). This store records an explicit per-checkout
// override so the user can diff against a branch of their choosing. It is keyed by
// (serverId, cwd) — never workspaceId — because the git diff is directory-backed: two workspaces
// on the same cwd share the same diff and therefore the same chosen base. Like the diff-mode
// override, it is in-memory only: it survives pane remounts within a session but resets on
// restart, falling back to the daemon default.

export interface BaseRefOverrideScopeInput {
  serverId: string;
  cwd: string;
}

interface BaseRefOverrideStoreState {
  overridesByScope: Record<string, string>;
}

interface BaseRefOverrideStoreActions {
  // Passing a null/blank baseRef clears the override, restoring the daemon default.
  setBaseRefOverride: (input: { scopeKey: string; baseRef: string | null }) => void;
}

type BaseRefOverrideStore = BaseRefOverrideStoreState & BaseRefOverrideStoreActions;

function encodeScopePart(value: string): string {
  return encodeURIComponent(value.trim());
}

function normalizeCwd(cwd: string): string {
  const trimmed = cwd.trim();
  if (trimmed === "/") {
    return trimmed;
  }
  return trimmed.replace(/\/+$/, "");
}

export function buildBaseRefOverrideKey(input: BaseRefOverrideScopeInput): string {
  return [
    "base-ref-override",
    `server=${encodeScopePart(input.serverId)}`,
    `cwd=${encodeScopePart(normalizeCwd(input.cwd))}`,
  ].join(":");
}

export const useBaseRefOverrideStore = create<BaseRefOverrideStore>()((set) => ({
  overridesByScope: {},
  setBaseRefOverride: ({ scopeKey, baseRef }) => {
    set((state) => {
      const trimmed = baseRef?.trim() ?? "";
      if (!trimmed) {
        if (!state.overridesByScope[scopeKey]) {
          return state;
        }
        const next = { ...state.overridesByScope };
        delete next[scopeKey];
        return { overridesByScope: next };
      }
      if (state.overridesByScope[scopeKey] === trimmed) {
        return state;
      }
      return {
        overridesByScope: { ...state.overridesByScope, [scopeKey]: trimmed },
      };
    });
  },
}));

export function useBaseRefOverride(scopeKey: string): string | undefined {
  return useBaseRefOverrideStore((state) => state.overridesByScope[scopeKey]);
}

export function useSetBaseRefOverride(): BaseRefOverrideStoreActions["setBaseRefOverride"] {
  return useBaseRefOverrideStore((state) => state.setBaseRefOverride);
}

export function useBaseRefOverrideKey(input: BaseRefOverrideScopeInput): string {
  const { serverId, cwd } = input;
  return useMemo(() => buildBaseRefOverrideKey({ serverId, cwd }), [serverId, cwd]);
}

export function resetBaseRefOverrideStore(): void {
  useBaseRefOverrideStore.setState({ overridesByScope: {} });
}
