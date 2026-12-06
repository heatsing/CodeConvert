import { hydrateRoot, createRoot } from "react-dom/client";
import { ToolNavigation } from "@/components/tool-navigation";
import { SiteHeader } from "@/components/site-header";
import { GoogleAnalytics } from "@/components/google-analytics";

// The static source indents element children. Restore React's exact text
// nodes only within interactive roots, leaving examples and inline spaces intact.
for (const root of document.querySelectorAll("#site-header, #navigation, #workspace, #privacy-settings")) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const indentation: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (/^\n +$/.test(node.data) && !node.parentElement?.closest("pre, code, textarea, script, style")) {
      indentation.push(node);
    }
  }
  for (const node of indentation) node.remove();
}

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
