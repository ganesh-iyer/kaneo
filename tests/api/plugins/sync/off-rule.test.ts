import { describe, expect, it } from "vite-plus/test";
import {
  defaultSyncRules,
  labelRuleSchema,
  matchesLabels,
  readSyncRules,
  syncRulesSchema,
} from "../../../../apps/api/src/plugins/sync/rules";
import { branchPatterns } from "../../../../apps/api/src/plugins/github/config";
import { updateGitHubBody } from "../../../../apps/api/src/github-integration/schema";

describe("sync rule mode off", () => {
  it("is a valid rule needing no labels", () => {
    expect(labelRuleSchema.safeParse({ mode: "off" }).success).toBe(true);
    expect(
      syncRulesSchema.safeParse({
        outgoing: { mode: "off" },
        incoming: { mode: "off" },
      }).success,
    ).toBe(true);
  });

  it("matches nothing, whatever labels are present", () => {
    expect(matchesLabels({ mode: "off" }, [])).toBe(false);
    expect(matchesLabels({ mode: "off" }, ["anything", "else"])).toBe(false);
  });

  it("still lets all and labels behave as before", () => {
    expect(matchesLabels({ mode: "all" }, [])).toBe(true);
    expect(
      matchesLabels({ mode: "labels", match: "any", labels: ["bug"] }, [
        "bug",
        "p1",
      ]),
    ).toBe(true);
    expect(
      matchesLabels({ mode: "labels", match: "any", labels: ["bug"] }, ["p1"]),
    ).toBe(false);
  });

  it("round-trips through a stored config", () => {
    const config = JSON.stringify({
      repositoryOwner: "ganesh-iyer",
      repositoryName: "dockson",
      installationId: 1,
      syncRules: { outgoing: { mode: "off" }, incoming: { mode: "off" } },
    });
    expect(readSyncRules(config)).toEqual({
      outgoing: { mode: "off" },
      incoming: { mode: "off" },
    });
  });

  it("documents that an ABSENT syncRules key still means all, not off", () => {
    // This is upstream behaviour and the reason "off" had to be added: the
    // quiet-looking option -- storing no rules at all -- is the permissive one.
    expect(readSyncRules(JSON.stringify({ repositoryOwner: "a" }))).toEqual(
      defaultSyncRules,
    );
    expect(defaultSyncRules.outgoing).toEqual({ mode: "all" });
  });
});

describe("github integration update body", () => {
  it("accepts branchPattern and syncRules", () => {
    const parsed = updateGitHubBody.safeParse({
      branchPattern: "{slug}-{number}/{title}",
      syncRules: {
        outgoing: { mode: "off" },
        incoming: { mode: "off" },
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a branch pattern that is not offered", () => {
    expect(
      updateGitHubBody.safeParse({ branchPattern: "{slug}_{number}" }).success,
    ).toBe(false);
  });

  it("offers the slash-separated pattern git can live with", () => {
    // A ref is either a file or a directory, so a repository that has ever held
    // the flat "dox-1" can never also hold "dox-1/anything".
    expect(branchPatterns).toContain("{slug}-{number}/{title}");
  });

  it("keeps every field optional, so a PATCH can set one thing", () => {
    expect(updateGitHubBody.safeParse({}).success).toBe(true);
    expect(updateGitHubBody.safeParse({ isActive: false }).success).toBe(true);
  });
});
