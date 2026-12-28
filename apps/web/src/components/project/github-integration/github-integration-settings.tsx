import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CodeHostingLoadError } from "@/components/project/code-hosting/code-hosting-load-error";
import { CodeHostingPanelSkeleton } from "@/components/project/code-hosting/code-hosting-panel-skeleton";
import { GithubConnectedPanel } from "@/components/project/github-integration/github-connected-panel";
import { GithubSetupPanel } from "@/components/project/github-integration/github-setup-panel";
import { useGithubAppInfo } from "@/components/project/github-integration/use-github-app-info";
import { Button } from "@/components/ui/button";
import useGetGithubIntegration from "@/hooks/queries/github-integration/use-get-github-integration";

type GitHubIntegrationSettingsProps = {
  projectId: string;
};

export function GitHubIntegrationSettings({
  projectId,
}: GitHubIntegrationSettingsProps) {
  const { t } = useTranslation();
  const {
    data: integrations,
    isLoading,
    error,
    refetch,
  } = useGetGithubIntegration(projectId);
  const { data: appInfo } = useGithubAppInfo();
  // The setup panel is permanent when nothing is connected, and opt-in once
  // something is: otherwise a project with one repository would always show an
  // empty repository picker under it.
  const [addingRepository, setAddingRepository] = useState(false);

  if (isLoading) return <CodeHostingPanelSkeleton />;
  if (error && !integrations)
    return (
      <CodeHostingLoadError error={error} onRetry={() => void refetch()} />
    );

  const connected = integrations ?? [];

  if (connected.length === 0)
    return <GithubSetupPanel projectId={projectId} appInfo={appInfo} />;

  return (
    <div className="flex flex-col gap-4">
      {connected.map((integration, index) => (
        <GithubConnectedPanel
          key={integration.id}
          projectId={projectId}
          integration={integration}
          appInfo={appInfo}
          // Sync rules are per project, not per repository — show them once.
          showSyncRules={index === 0}
        />
      ))}

      {addingRepository ? (
        <GithubSetupPanel projectId={projectId} appInfo={appInfo} />
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setAddingRepository(true)}
        >
          <PlusIcon className="size-4" />
          {t("settings:githubIntegration.addRepository", {
            defaultValue: "Connect another repository",
          })}
        </Button>
      )}
    </div>
  );
}
