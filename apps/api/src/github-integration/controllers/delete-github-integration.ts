import { eq } from "drizzle-orm";
import db from "../../database";
import { integrationTable } from "../../database/schema";
import { resolveProjectIntegration } from "./resolve-project-integration";

// Unlinks ONE repository. A project may hold several, so which one is resolved
// explicitly rather than guessed — see resolve-project-integration.
async function deleteGithubIntegration(
  projectId: string,
  integrationId?: string,
) {
  const existingIntegration = await resolveProjectIntegration(
    projectId,
    integrationId,
  );

  await db
    .delete(integrationTable)
    .where(eq(integrationTable.id, existingIntegration.id));

  return { success: true, message: "GitHub integration deleted" };
}

export default deleteGithubIntegration;
