import { and, asc, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { integrationTable } from "../../database/schema";

/**
 * The one of a project's GitHub integrations a request is about.
 *
 * A project may be linked to several repositories, so "the project's
 * integration" is no longer a well-defined thing. Rather than pick one — which
 * would quietly write settings to, or delete, whichever row happened to come
 * back first — this resolves explicitly:
 *
 *   - `integrationId` given: that row, and it must belong to this project.
 *   - omitted, exactly one row: that row. Keeps every caller written against
 *     the old one-repository-per-project API working untouched.
 *   - omitted, several rows: 409, listing the ids so the caller can say which.
 */
export async function resolveProjectIntegration(
  projectId: string,
  integrationId?: string,
) {
  const integrations = await db.query.integrationTable.findMany({
    where: and(
      eq(integrationTable.projectId, projectId),
      eq(integrationTable.type, "github"),
    ),
    orderBy: [asc(integrationTable.createdAt), asc(integrationTable.id)],
  });

  if (integrations.length === 0) {
    throw new HTTPException(404, { message: "Integration not found" });
  }

  if (integrationId) {
    const match = integrations.find(
      (candidate) => candidate.id === integrationId,
    );
    if (!match) {
      throw new HTTPException(404, {
        message: "Integration not found for this project",
      });
    }
    return match;
  }

  if (integrations.length > 1) {
    throw new HTTPException(409, {
      message: `This project has ${integrations.length} GitHub integrations; pass integrationId to say which (${integrations
        .map((candidate) => candidate.id)
        .join(", ")})`,
    });
  }

  const only = integrations[0];
  if (!only) {
    throw new HTTPException(404, { message: "Integration not found" });
  }
  return only;
}

export default resolveProjectIntegration;
