import type { GithubIntegration } from "@/fetchers/github-integration/get-github-integration";

/**
 * The one of a project's GitHub repositories that stands for the project on
 * surfaces showing a single value — the integrations list's status line, the
 * automations summary, the branch name offered for a task.
 *
 * A project may be linked to several repositories, but those surfaces each have
 * room for one. Taking the first ACTIVE link (falling back to the first link at
 * all) keeps them deterministic and leaves the single-repository case — which
 * is nearly every project — reading exactly as it did before.
 *
 * The settings panel does not use this: it renders every repository.
 */
export function primaryGithubIntegration(
  integrations: GithubIntegration[] | undefined,
): GithubIntegration | undefined {
  if (!integrations?.length) return undefined;
  return (
    integrations.find((integration) => integration.isActive) ?? integrations[0]
  );
}

export default primaryGithubIntegration;
