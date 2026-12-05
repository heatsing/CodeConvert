import { hydrateRoot, createRoot } from "react-dom/client";
import { ToolNavigation } from "@/components/tool-navigation";
import { SiteHeader } from "@/components/site-header";
import { GoogleAnalytics } from "@/components/google-analytics";

const navigation = document.getElementById("navigation");
const header = document.getElementById("site-header");
const analytics = document.getElementById("analytics");
if (header) hydrateRoot(header, <SiteHeader />);
if (navigation)
  hydrateRoot(
    navigation,
    <ToolNavigation pathname={navigation.dataset.path!} />,
  );
if (analytics) createRoot(analytics).render(<GoogleAnalytics />);

const workspace = document.getElementById("workspace");
const settings = document.getElementById("privacy-settings");
if (workspace) {
  const { Workspace } = await import("./workspace");
  const props = JSON.parse(
    document.getElementById("workspace-data")!.textContent!,
  );
  hydrateRoot(workspace, <Workspace {...props} />, {
    identifierPrefix: "tool-",
  });
}
if (settings) {
  const { AnalyticsSettings } = await import("@/components/analytics-settings");
  hydrateRoot(settings, <AnalyticsSettings />);
}
