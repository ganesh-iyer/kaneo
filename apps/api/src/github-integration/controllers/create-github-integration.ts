import { and, eq, or, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import * as v from "valibot";
import db from "../../database";
import { integrationTable, projectTable } from "../../database/schema";
import {
  defaultGitHubConfig,
  githubConfigSchema,
} from "../../plugins/github/config";
import { verifyRepositoryOwner } from "./verify-repository-owner";

async function createGithubIntegration({
  userId,
  projectId,
  repositoryOwner,
  repositoryName,
}: {
  userId: string;
  projectId: string;
  repositoryOwner: string;
  repositoryName: string;
}) {
  const project = await db.query.projectTable.findFirst({
    where: eq(projectTable.id, projectId),
  });

  if (!project) {
    throw new HTTPException(404, { message: "Project not found" });
  }

  const binding = await verifyRepositoryOwner(
    userId,
    repositoryOwner,
    repositoryName,
  );
  const { installationId } = binding;

  // A project may be linked to several repositories, so this looks for the row
  // holding THIS repository rather than "the project's integration". A row for
  // another repository is left alone: external issue and PR numbers are scoped
  // to a repository, so each one needs its own integration id and its own
  // external_link rows. Reusing one id across repos would reinterpret its
  // existing links in the wrong repo — which is why connecting a second
  // repository used to be refused with a 409 instead of being stored.
  //
  // The repository lives inside the JSON config, so the match is made IN the
  // query rather than by reading all of the project's rows back and comparing
  // here. That keeps this one query, scoped to this project — which is what
  // stops linking from ever consulting another tenant's integrations, and is
  // asserted by tests/api/github-integration/repository-binding.test.ts.
  // Rows written before repositoryId existed carry owner/name only, hence the
  // fallback arm.
  const existingIntegration = await db.query.integrationTable.findFirst({
    where: and(
      eq(integrationTable.projectId, projectId),
      eq(integrationTable.type, "github"),
      or(
        sql`(${integrationTable.config}::jsonb->>'repositoryId')::bigint = ${binding.repositoryId}`,
        and(
          sql`${integrationTable.config}::jsonb->>'repositoryId' IS NULL`,
          sql`lower(${integrationTable.config}::jsonb->>'repositoryOwner') = ${binding.repositoryOwner.toLowerCase()}`,
          sql`lower(${integrationTable.config}::jsonb->>'repositoryName') = ${binding.repositoryName.toLowerCase()}`,
        ),
      ),
    ),
  });

  let previousConfig = {};
  if (existingIntegration) {
    // Reconnecting the repository this row already holds — keep its settings
    // (branchPattern, syncRules, …) and refresh the verified binding.
    let previous: unknown;
    try {
      previous = JSON.parse(existingIntegration.config);
    } catch {
      previous = null;
    }
    const parsed = v.safeParse(githubConfigSchema, previous);
    if (parsed.success) previousConfig = parsed.output;
  }
  const config = { ...defaultGitHubConfig, ...previousConfig, ...binding };

  if (existingIntegration) {
    const [updatedIntegration] = await db
      .update(integrationTable)
      .set({
        config: JSON.stringify(config),
        isActive: true,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(integrationTable.id, existingIntegration.id),
          eq(integrationTable.config, existingIntegration.config),
        ),
      )
      .returning();

    if (!updatedIntegration)
      throw new HTTPException(409, {
        message: "GitHub integration changed; refresh before reconnecting",
      });

    return {
      id: updatedIntegration.id,
      projectId: updatedIntegration?.projectId,
      repositoryOwner: binding.repositoryOwner,
      repositoryName: binding.repositoryName,
      installationId,
      requiresVerification: false,
      isActive: updatedIntegration?.isActive,
      createdAt: updatedIntegration?.createdAt,
      updatedAt: updatedIntegration?.updatedAt,
    };
  }

  const [newIntegration] = await db
    .insert(integrationTable)
    .values({
      projectId,
      type: "github",
      config: JSON.stringify(config),
      isActive: true,
    })
    .returning();

  return {
    id: newIntegration?.id,
    projectId: newIntegration?.projectId,
    repositoryOwner: binding.repositoryOwner,
    repositoryName: binding.repositoryName,
    installationId,
    requiresVerification: false,
    isActive: newIntegration?.isActive,
    createdAt: newIntegration?.createdAt,
    updatedAt: newIntegration?.updatedAt,
  };
}

export default createGithubIntegration;
