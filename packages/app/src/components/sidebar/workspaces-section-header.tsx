import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import {
  SIDEBAR_DISPLAY_MENU_TRIGGER_SIZE,
  SidebarDisplayPreferencesMenu,
} from "@/components/sidebar/display-preferences/menu";
import { sectionActionSlot } from "@/components/sidebar/sidebar-metrics";
import { SidebarSectionHeader } from "@/components/sidebar/sidebar-section-header";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsCompactFormFactor } from "@/constants/layout";
import { useSidebarCollapsedSectionsStore } from "@/stores/sidebar-collapsed-sections-store";
import { useSosShellEnabled } from "@/sos/shell-enabled";

/**
 * The Workspaces section header. It carries the display menu, which is the way back out of a
 * filter, so a list that a filter emptied still shows it. `ruled` is false when nothing sits
 * above it in the list and the nav separator already draws the line; `peek` is as on
 * `SidebarSectionHeader`.
 */
export function WorkspacesSectionHeader({ ruled, peek }: { ruled: boolean; peek: boolean }) {
  const isCompact = useIsCompactFormFactor();
  const collapsed = useSidebarCollapsedSectionsStore((state) => state.collapsedWorkspaces);
  const toggle = useSidebarCollapsedSectionsStore((state) => state.toggleWorkspacesCollapsed);
  // SOS: the tool-window header above already says "Workspaces" and carries the display menu and,
  // in its ⋮ menu, the fold. The section header shows where it still tells something: below
  // Pinned, or while the list is folded.
  const sosShell = useSosShellEnabled();
  if (sosShell && !ruled && !collapsed) return null;
  return (
    <SidebarSectionHeader
      title="Workspaces"
      collapsed={collapsed}
      onToggle={toggle}
      ruled={ruled}
      showRule={false}
      peek={peek}
      testID="sidebar-workspaces-section-header"
      actions={isCompact || sosShell ? undefined : displayMenuAction}
    />
  );
}

function DisplayMenuAction() {
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <View style={styles.railSlot}>
          <SidebarDisplayPreferencesMenu />
        </View>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="center" offset={8}>
        <Text style={styles.tooltipText}>Display preferences</Text>
      </TooltipContent>
    </Tooltip>
  );
}

// One element for every render, so the header's `actions` prop keeps its identity.
const displayMenuAction = <DisplayMenuAction />;

const styles = StyleSheet.create((theme) => ({
  railSlot: sectionActionSlot(SIDEBAR_DISPLAY_MENU_TRIGGER_SIZE),
  tooltipText: {
    fontSize: theme.fontSize.base,
    color: theme.colors.popoverForeground,
  },
}));
