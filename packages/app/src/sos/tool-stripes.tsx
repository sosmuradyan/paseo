import { router, usePathname } from "expo-router";
import Archive from "lucide-react-native/icons/archive";
import Blocks from "lucide-react-native/icons/blocks";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import Layers from "lucide-react-native/icons/layers";
import { useCallback, useEffect, useMemo } from "react";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { SidebarHelpMenu } from "@/components/sidebar/sidebar-help-menu";
import { PressHighlight } from "@/components/ui/press-highlight";
import { useKeyboardShortcutsStore } from "@/stores/keyboard-shortcuts-store";
import { navigateToLastWorkspace } from "@/stores/navigation-active-workspace-store";
import { usePanelStore } from "@/stores/panel-store";
import type { Theme } from "@/styles/theme";
import { buildSchedulesRoute, buildSettingsHostSectionRoute } from "@/utils/host-routes";
import { SOS_STRIPE_WIDTH } from "./metrics";
import { useSosActiveWorkspace } from "./use-shell-data";

const mutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundMuted });
const activeIcon = (theme: Theme) => ({ color: theme.colors.foreground });
const ThemedLayers = withUnistyles(Layers);
const ThemedArchive = withUnistyles(Archive);
const ThemedCalendarClock = withUnistyles(CalendarClock);
const ThemedBlocks = withUnistyles(Blocks);
type ThemedIcon = typeof ThemedLayers;

/**
 * `panel` names the tool window the button opens, so the shell stylesheet can paint the
 * active button solid accent while focus is inside that panel, as JetBrains does.
 */
function StripeButton({
  icon,
  label,
  active,
  panel,
  onPress,
}: {
  icon: ThemedIcon;
  label: string;
  active: boolean;
  panel?: "workspaces";
  onPress: () => void;
}) {
  const Icon = icon;
  const dataSet = useMemo(
    () => (panel ? { sosStripe: panel, sosStripeActive: active ? "true" : "false" } : undefined),
    [active, panel],
  );
  const accessibilityState = useMemo(() => ({ selected: active }), [active]);
  const buttonStyle = useCallback(
    ({ hovered }: { hovered?: boolean }) => [
      styles.button,
      hovered && styles.buttonHovered,
      active && styles.buttonActive,
    ],
    [active],
  );
  return (
    <PressHighlight
      accessibilityLabel={label}
      accessibilityState={accessibilityState}
      dataSet={dataSet}
      onPress={onPress}
      style={buttonStyle}
    >
      <Icon size={16} uniProps={active ? activeIcon : mutedIcon} />
    </PressHighlight>
  );
}

// Workspaces and Schedules are one JetBrains tool-window group: one shows at a time. Opening
// Schedules hides the Workspaces panel; leaving it brings the panel back.
let reopenWorkspacesOnLeave = false;

function isStripePage(pathname: string): boolean {
  return pathname.includes("/schedules");
}

/** Left edge: the app's navigation tool windows. */
export function SosLeftStripe() {
  const pathname = usePathname();
  const isWorkspacesOpen = usePanelStore((state) => state.desktop.agentListOpen);
  const toggleWorkspaces = usePanelStore((state) => state.toggleDesktopAgentList);
  const openWorkspacesPanel = usePanelStore((state) => state.openDesktopAgentList);
  const closeWorkspacesPanel = usePanelStore((state) => state.closeDesktopAgentList);
  const onStripePage = isStripePage(pathname);
  // Settings draws its own navigation in place of the Workspaces panel.
  const isSettings = pathname.includes("/settings");

  useEffect(() => {
    if (onStripePage || !reopenWorkspacesOnLeave) return;
    reopenWorkspacesOnLeave = false;
    openWorkspacesPanel();
  }, [onStripePage, openWorkspacesPanel]);

  const openStripePage = useCallback(
    (route: Parameters<typeof router.push>[0]) => {
      if (isWorkspacesOpen && !onStripePage) {
        reopenWorkspacesOnLeave = true;
        closeWorkspacesPanel();
      }
      router.push(route);
    },
    [closeWorkspacesPanel, isWorkspacesOpen, onStripePage],
  );
  const pressWorkspaces = useCallback(() => {
    if (!onStripePage && !isSettings) {
      toggleWorkspaces();
      return;
    }
    reopenWorkspacesOnLeave = false;
    openWorkspacesPanel();
    navigateToLastWorkspace();
  }, [isSettings, onStripePage, openWorkspacesPanel, toggleWorkspaces]);
  // Upstream 0.21 replaced the History page with the command center's Archived tab.
  const setCommandCenterOpen = useKeyboardShortcutsStore((state) => state.setCommandCenterOpen);
  const openArchived = useCallback(
    () => setCommandCenterOpen(true, { tab: "archived" }),
    [setCommandCenterOpen],
  );
  const openSchedules = useCallback(() => openStripePage(buildSchedulesRoute()), [openStripePage]);
  const { serverId } = useSosActiveWorkspace();
  const openPlugins = useCallback(() => {
    if (serverId) router.push(buildSettingsHostSectionRoute(serverId, "plugins"));
  }, [serverId]);

  return (
    <View style={styles.stripe}>
      <StripeButton
        icon={ThemedLayers}
        label="Workspaces"
        active={isWorkspacesOpen && !isSettings}
        panel="workspaces"
        onPress={pressWorkspaces}
      />
      <View style={styles.divider} />
      <StripeButton icon={ThemedArchive} label="Archived" active={false} onPress={openArchived} />
      <StripeButton
        icon={ThemedCalendarClock}
        label="Schedules"
        active={pathname.includes("/schedules")}
        onPress={openSchedules}
      />
      <View style={styles.grow} />
      {serverId ? (
        <StripeButton
          icon={ThemedBlocks}
          label="Plugins"
          active={pathname.endsWith("/plugins")}
          onPress={openPlugins}
        />
      ) : null}
      <SidebarHelpMenu />
      <View style={styles.bottomGap} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  stripe: {
    width: SOS_STRIPE_WIDTH,
    alignItems: "center",
    gap: 2,
    paddingTop: theme.spacing[0.5],
  },
  button: {
    width: 26,
    height: 26,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonHovered: {
    backgroundColor: theme.colors.interactionHighlight,
  },
  divider: {
    width: 16,
    height: 1,
    marginVertical: 2,
    backgroundColor: theme.colors.border,
  },
  grow: {
    flex: 1,
  },
  bottomGap: {
    height: 6,
  },
  buttonActive: {
    backgroundColor: theme.colors.surface3,
  },
}));
