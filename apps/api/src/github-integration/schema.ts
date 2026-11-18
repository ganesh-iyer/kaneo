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

export const updateGitHubBody = z.object({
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
});
