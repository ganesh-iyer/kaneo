import { and, asc, eq } from "drizzle-orm";
import db from "../../database";
import { githubImportTable, integrationTable } from "../../database/schema";
import {
  defaultGitHubConfig,
  type GitHubConfig,
  hasVerifiedGitHubBinding,
} from "../../plugins/github/config";

import { importProgress } from "../import-state";

// A project may be linked to several repositories, so this returns a LIST.
// Ordered by creation so the first repository connected stays first in the UI
// rather than reshuffling whenever a row is touched.
async function getGithubIntegration(projectId: string) {
  const integrations = await db.query.integrationTable.findMany({
    where: and(
      eq(integrationTable.projectId, projectId),
      eq(integrationTable.type, "github"),
    ),
    orderBy: [asc(integrationTable.createdAt), asc(integrationTable.id)],
  });

  return Promise.all(
    integrations.map(async (integration) => {
      const config = JSON.parse(integration.config) as GitHubConfig;

      const run = await db.query.githubImportTable.findFirst({
        where: eq(githubImportTable.integrationId, integration.id),
      });

      return {
        ...(run && run.state.repositoryId === config.repositoryId
          ? { importProgress: importProgress(run.runId, run.state) }
          : {}),
        id: integration.id,
        projectId: integration.projectId,
        repositoryOwner: config.repositoryOwner,
        repositoryName: config.repositoryName,
        repositoryId: config.repositoryId,
        installationId: config.installationId,
        branchPattern:
          config.branchPattern || defaultGitHubConfig.branchPattern,
        commentTaskLinkOnGitHubIssue:
          config.commentTaskLinkOnGitHubIssue !== false,
        isActive: integration.isActive && hasVerifiedGitHubBinding(config),
        requiresVerification: !hasVerifiedGitHubBinding(config),
        createdAt: integration.createdAt,
        updatedAt: integration.updatedAt,
      };
    }),
  );
}

export default getGithubIntegration;
