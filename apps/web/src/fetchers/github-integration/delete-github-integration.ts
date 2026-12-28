import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";

// `integrationId` says WHICH repository to unlink. A project may hold
// several; the API only infers it when there is exactly one.
async function deleteGithubIntegration(
  projectId: string,
  integrationId?: string,
) {
  const response = await client["github-integration"].project[
    ":projectId"
  ].$delete({
    param: { projectId },
    query: integrationId ? { integrationId } : {},
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  const result = await response.json();
  return result;
}

export default deleteGithubIntegration;
