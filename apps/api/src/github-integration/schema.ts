import { z } from "../openapi";
import { branchPatterns } from "../plugins/github/config";
import { syncRulesSchema } from "../plugins/sync/rules";

const repositoryRef = {
  repositoryOwner: z.string().min(1).max(100),
  repositoryName: z.string().min(1).max(100),
};

export const verifyGitHubBody = z.object({
  projectId: z.string().min(1),
  ...repositoryRef,
});

export const createGitHubBody = z.object(repositoryRef);

// Which of the project's repositories a request acts on. Optional, so the
// single-repository case — and every command written against the old
// one-integration-per-project API — keeps working unchanged; required only
// once a project has more than one, where guessing would silently write to the
// wrong repository.
const integrationSelector = z.string().min(1).max(128).optional().openapi({
  description:
    "Integration id to act on. Optional when the project has exactly one GitHub integration; required when it has several.",
});

export const deleteGitHubQuery = z.object({
  integrationId: integrationSelector,
});

export const updateGitHubBody = z.object({
  integrationId: integrationSelector,
  isActive: z.boolean().optional(),
  commentTaskLinkOnGitHubIssue: z.boolean().optional(),
  // branchPattern and syncRules were readable but not writable: they appeared
  // in the GET response and nowhere in a request body, so the only way to
  // change them was the settings UI or a hand-written UPDATE against
  // integration.config. Both now take the same route as every other field.
  branchPattern: z.enum(branchPatterns).optional().openapi({
    description:
      "Template for the branch name Kaneo suggests for a task. Tokens: {slug}, {number}, {title}.",
  }),
  syncRules: syncRulesSchema.optional().openapi({
    description:
      'Which tasks become provider issues and which issues are imported. Set either direction to mode "off" to disable it; omitting the field leaves the stored rules unchanged.',
  }),
});

export const repositoryPageQuery = z.object({
  installationPage: z
    .string()
    .regex(/^[1-9][0-9]{0,5}$/)
    .default("1")
    .transform(Number),
  repositoryPage: z
    .string()
    .regex(/^[1-9][0-9]{0,5}$/)
    .default("1")
    .transform(Number),
  search: z.string().trim().max(100).optional().openapi({
    description:
      "Case-insensitive match on the repository full name or description. When set, one request scans up to 10 pages of 100 repositories across installations and returns every match it finds, with `nextPage` set to resume the scan.",
  }),
});

export const importGitHubBody = z.object({
  projectId: z.string().min(1).max(128),
  runId: z.string().min(1).max(128).optional(),
  integrationId: integrationSelector,
});
