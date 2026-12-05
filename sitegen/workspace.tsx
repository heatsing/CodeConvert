import { DirectoryToolWorkspace } from "@/components/directory-tool-workspace";
import { OnlineToolWorkspace } from "@/components/online-tool-workspace";
import { ToolBreadcrumbs } from "@/components/tool-breadcrumbs";
import { ToolLayout } from "@/components/tool-layout";
import type { DirectoryTool } from "@/lib/home-tools";
import type { OnlineTool } from "@/lib/online-tools";
import type { ToolConfig } from "@/lib/tools";

export type WorkspaceProps =
  | { kind: "core"; tool: ToolConfig }
  | { kind: "online"; tool: OnlineTool }
  | { kind: "directory"; tool: DirectoryTool; unavailableReason?: string };

export function Workspace(props: WorkspaceProps) {
  if (props.kind === "core")
    return (
      <>
        <ToolBreadcrumbs name={props.tool.name} />
        <ToolLayout tool={props.tool} />
      </>
    );
  if (props.kind === "online") return <OnlineToolWorkspace tool={props.tool} />;
  return (
    <DirectoryToolWorkspace
      tool={props.tool}
      unavailableReason={props.unavailableReason}
    />
  );
}
