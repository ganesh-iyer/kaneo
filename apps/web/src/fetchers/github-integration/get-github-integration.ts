import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";

async function getGithubIntegration(projectId: string) {
  const response = await client["github-integration"].project[
    ":projectId"
  ].$get({
    param: { projectId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  const data = await response.json();
  return data;
}

// The endpoint returns every repository linked to the project, so the type
// named after ONE integration is one element of that list — which is what the
// panels and summaries all deal in.
export type GithubIntegration = NonNullable<
  Awaited<ReturnType<typeof getGithubIntegration>>
>[number];

export default getGithubIntegration;
