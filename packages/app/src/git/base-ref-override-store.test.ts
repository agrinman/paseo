import { afterEach, describe, expect, it } from "vitest";
import {
  buildBaseRefOverrideKey,
  resetBaseRefOverrideStore,
  useBaseRefOverrideStore,
} from "./base-ref-override-store";

afterEach(() => {
  resetBaseRefOverrideStore();
});

describe("buildBaseRefOverrideKey", () => {
  it("keys by server and normalized cwd, ignoring trailing slashes and whitespace", () => {
    expect(buildBaseRefOverrideKey({ serverId: " local ", cwd: "/repo/" })).toBe(
      "base-ref-override:server=local:cwd=%2Frepo",
    );
    expect(buildBaseRefOverrideKey({ serverId: "local", cwd: "/repo" })).toBe(
      buildBaseRefOverrideKey({ serverId: "local", cwd: "/repo/" }),
    );
  });

  it("keeps the root path intact", () => {
    expect(buildBaseRefOverrideKey({ serverId: "local", cwd: "/" })).toBe(
      "base-ref-override:server=local:cwd=%2F",
    );
  });
});

describe("setBaseRefOverride", () => {
  const scopeKey = "base-ref-override:server=local:cwd=%2Frepo";

  it("stores a trimmed override", () => {
    useBaseRefOverrideStore.getState().setBaseRefOverride({ scopeKey, baseRef: "  develop " });
    expect(useBaseRefOverrideStore.getState().overridesByScope[scopeKey]).toBe("develop");
  });

  it("clears the override when given null or blank, restoring the default", () => {
    const store = useBaseRefOverrideStore.getState();
    store.setBaseRefOverride({ scopeKey, baseRef: "develop" });
    store.setBaseRefOverride({ scopeKey, baseRef: null });
    expect(useBaseRefOverrideStore.getState().overridesByScope[scopeKey]).toBeUndefined();

    store.setBaseRefOverride({ scopeKey, baseRef: "develop" });
    store.setBaseRefOverride({ scopeKey, baseRef: "   " });
    expect(useBaseRefOverrideStore.getState().overridesByScope[scopeKey]).toBeUndefined();
  });

  it("keeps store identity when setting an unchanged value or clearing an absent key", () => {
    const store = useBaseRefOverrideStore.getState();
    store.setBaseRefOverride({ scopeKey, baseRef: "develop" });
    const afterFirst = useBaseRefOverrideStore.getState().overridesByScope;

    store.setBaseRefOverride({ scopeKey, baseRef: "develop" });
    expect(useBaseRefOverrideStore.getState().overridesByScope).toBe(afterFirst);

    const otherKey = "base-ref-override:server=local:cwd=%2Fother";
    const before = useBaseRefOverrideStore.getState().overridesByScope;
    store.setBaseRefOverride({ scopeKey: otherKey, baseRef: null });
    expect(useBaseRefOverrideStore.getState().overridesByScope).toBe(before);
  });

  it("scopes overrides independently per checkout", () => {
    const store = useBaseRefOverrideStore.getState();
    const repoA = buildBaseRefOverrideKey({ serverId: "local", cwd: "/a" });
    const repoB = buildBaseRefOverrideKey({ serverId: "local", cwd: "/b" });
    store.setBaseRefOverride({ scopeKey: repoA, baseRef: "develop" });
    store.setBaseRefOverride({ scopeKey: repoB, baseRef: "release" });
    expect(useBaseRefOverrideStore.getState().overridesByScope[repoA]).toBe("develop");
    expect(useBaseRefOverrideStore.getState().overridesByScope[repoB]).toBe("release");
  });
});
