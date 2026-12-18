import { router } from "expo-router";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import GitBranch from "lucide-react-native/icons/git-branch";
import GitCompare from "lucide-react-native/icons/git-compare";
import Plus from "lucide-react-native/icons/plus";
import Search from "lucide-react-native/icons/search";
import Settings from "lucide-react-native/icons/settings";
import { useCallback, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { BranchSwitcher } from "@/components/branch-switcher";
import { DiffStat } from "@/components/diff-stat";
import { PressHighlight } from "@/components/ui/press-highlight";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useVisibleWorkspaceDiffStat } from "@/composer/workspace-diff-stat";
import { useSettings } from "@/hooks/use-settings";
import { buildWorkspaceTabPersistenceKey } from "@/workspace-tabs/model";
import { openComposerChanges } from "@/workspace-tabs/open-supporting-view";
import { TitlebarDragRegion } from "@/components/desktop/titlebar-drag-region";
import { ProjectIconView } from "@/components/project-icon-view";
import { Combobox, ComboboxItem, type ComboboxProps } from "@/components/ui/combobox";
import { useActionRegistry } from "@/actions";
import { navigateToWorkspace } from "@/stores/navigation-active-workspace-store";
import { useKeyboardShortcutsStore } from "@/stores/keyboard-shortcuts-store";
import type { Theme } from "@/styles/theme";
import { WindowChromeSafeArea } from "@/utils/desktop-window";
import { buildSettingsRoute } from "@/utils/host-routes";
import { projectIconPlaceholderLabelFromDisplayName } from "@/utils/project-display-name";
import { useSosHeaderSlotRef } from "./header-slot";
import { SOS_TOOLBAR_HEIGHT } from "./metrics";
import { SosAirStatusGlyph } from "./air-status";
import { SosNotificationsButton } from "./notifications";
import { useSosProjectGlow } from "./shell-css";
import {
  useSosActiveWorkspace,
  useSosAgentCounts,
  useSosCheckout,
  useSosProjects,
} from "./use-shell-data";

const ThemedSearch = withUnistyles(Search);
const ThemedSettings = withUnistyles(Settings);
const ThemedPlus = withUnistyles(Plus);
const ThemedChevronDown = withUnistyles(ChevronDown);
const ThemedGitBranch = withUnistyles(GitBranch);
const ThemedGitCompare = withUnistyles(GitCompare);
const mutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundMuted });
const foregroundIcon = (theme: Theme) => ({ color: theme.colors.foreground });

/**
 * JetBrains main toolbar: project and branch widgets on the left, the agent run widget,
 * New agent, Notifications, Search and Settings on the right. The right slot also receives
 * the focused workspace's own header actions (scripts, open in editor, Explorer toggle,
 * plugin buttons).
 */
export function SosToolbar() {
  const leftSlotRef = useSosHeaderSlotRef("left");
  const rightSlotRef = useSosHeaderSlotRef("right");
  const setCommandCenterOpen = useKeyboardShortcutsStore((state) => state.setCommandCenterOpen);
  const openSearch = useCallback(() => setCommandCenterOpen(true), [setCommandCenterOpen]);
  const openSettings = useCallback(() => router.push(buildSettingsRoute()), []);
  const { selection, workspace } = useSosActiveWorkspace();

  return (
    <WindowChromeSafeArea placement="inline" horizontalPadding={8} style={styles.toolbar}>
      <TitlebarDragRegion />
      {selection && workspace ? (
        <>
          <ProjectWidget serverId={selection.serverId} workspaceId={selection.workspaceId} />
          <BranchWidget
            serverId={selection.serverId}
            workspaceId={selection.workspaceId}
            cwd={workspace.workspaceDirectory}
          />
          <ChangesWidget serverId={selection.serverId} workspaceId={selection.workspaceId} />
        </>
      ) : null}
      {/* The focused workspace's menu: Import agent, Copy path, Copy branch name, Setup. */}
      <View ref={leftSlotRef} style={styles.rightSlot} />
      <View style={styles.spacer} pointerEvents="none" />
      <AgentStatusWidget />
      <View ref={rightSlotRef} dataSet={TOOLBAR_DATA_SET} style={styles.rightSlot} />
      {selection ? <NewAgentButton /> : null}
      <SosNotificationsButton />
      <IconButton label="Search" onPress={openSearch}>
        <ThemedSearch size={16} uniProps={mutedIcon} />
      </IconButton>
      <IconButton label="Settings" onPress={openSettings}>
        <ThemedSettings size={16} uniProps={mutedIcon} />
      </IconButton>
    </WindowChromeSafeArea>
  );
}

const TOOLBAR_DATA_SET = { sosToolbar: "true" };

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <PressHighlight accessibilityLabel={label} onPress={onPress} style={iconButtonStyle}>
      {children}
    </PressHighlight>
  );
}

function iconButtonStyle({ hovered }: { hovered?: boolean }) {
  return [styles.iconButton, hovered && styles.hovered];
}

function projectBadgeLabel(projectName: string, letters: number): string {
  return projectIconPlaceholderLabelFromDisplayName(projectName).slice(0, letters).toUpperCase();
}

function widgetStyle({ hovered }: { hovered?: boolean }) {
  return [styles.widget, hovered && styles.hovered];
}

/** Project switcher: same identity color and initial as the sidebar's project badge. */
function ProjectWidget({ serverId, workspaceId }: { serverId: string; workspaceId: string }) {
  const anchorRef = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const { projects: list, current } = useSosProjects(serverId, workspaceId);
  useSosProjectGlow(current?.viewKey ?? null);
  const options = useMemo(
    () =>
      list
        .filter((project) => project.workspaces.length > 0)
        .map((project) => ({ id: project.viewKey, label: project.projectName })),
    [list],
  );
  const handleSelect = useCallback(
    (viewKey: string) => {
      const project = list.find((candidate) => candidate.viewKey === viewKey);
      const target = project?.workspaces[0];
      if (target)
        navigateToWorkspace({ serverId: target.serverId, workspaceId: target.workspaceId });
      setOpen(false);
    },
    [list],
  );
  const renderOption = useCallback<NonNullable<ComboboxProps["renderOption"]>>(
    ({ option, selected, active, onPress }) => (
      <ProjectOption
        id={option.id}
        label={option.label}
        selected={selected}
        active={active}
        onPress={onPress}
      />
    ),
    [],
  );
  const openSwitcher = useCallback(() => setOpen(true), []);

  if (!current) return null;
  return (
    <View ref={anchorRef} collapsable={false}>
      <PressHighlight
        accessibilityLabel={`Project ${current.projectName}`}
        onPress={openSwitcher}
        style={widgetStyle}
      >
        <ProjectIconView
          iconDataUri={null}
          initial={projectBadgeLabel(current.projectName, 2)}
          projectViewKey={current.viewKey}
          size={20}
          textStyle={styles.badgeText}
        />
        <Text style={styles.projectName} numberOfLines={1}>
          {current.projectName}
        </Text>
        <ThemedChevronDown size={14} uniProps={mutedIcon} />
      </PressHighlight>
      <Combobox
        options={options}
        value={current.viewKey}
        onSelect={handleSelect}
        searchable
        searchPlaceholder="Switch project"
        title="Projects"
        open={open}
        onOpenChange={setOpen}
        anchorRef={anchorRef}
        desktopPlacement="bottom-start"
        desktopPreventInitialFlash
        desktopMinWidth={260}
        renderOption={renderOption}
      />
    </View>
  );
}

function ProjectOption({
  id,
  label,
  selected,
  active,
  onPress,
}: {
  id: string;
  label: string;
  selected: boolean;
  active: boolean;
  onPress: () => void;
}) {
  const leadingSlot = useMemo(
    () => (
      <ProjectIconView
        iconDataUri={null}
        initial={projectBadgeLabel(label, 1)}
        projectViewKey={id}
        size={16}
        textStyle={styles.badgeTextSmall}
      />
    ),
    [id, label],
  );
  return (
    <ComboboxItem
      label={label}
      selected={selected}
      active={active}
      onPress={onPress}
      leadingSlot={leadingSlot}
    />
  );
}

/** Branch widget: upstream's BranchSwitcher behind a JetBrains-style git icon. */
function BranchWidget({
  serverId,
  workspaceId,
  cwd,
}: {
  serverId: string;
  workspaceId: string;
  cwd: string;
}) {
  const { isGit, branch } = useSosCheckout(serverId, cwd);
  if (!isGit || !branch) return null;
  return (
    <View style={styles.branchWidget}>
      <ThemedGitBranch size={14} uniProps={mutedIcon} />
      <BranchSwitcher
        currentBranchName={branch}
        serverId={serverId}
        workspaceId={workspaceId}
        workspaceDirectory={cwd}
        isGitCheckout
        testID="sos-toolbar-branch-switcher"
      />
    </View>
  );
}

/**
 * Air's "Review Code +94 −0" button in the session header: the workspace's uncommitted line
 * counts, opening the Changes tab. Upstream draws the same counts as a pill over the composer.
 */
function ChangesWidget({ serverId, workspaceId }: { serverId: string; workspaceId: string }) {
  const diffStat = useVisibleWorkspaceDiffStat(serverId, workspaceId);
  const openInSidePane = useSettings((settings) => settings.openInSidePane);
  const handlePress = useCallback(() => {
    openComposerChanges({
      isCompact: false,
      workspaceKey: buildWorkspaceTabPersistenceKey({ serverId, workspaceId }),
      preferences: openInSidePane,
    });
  }, [openInSidePane, serverId, workspaceId]);
  if (!diffStat) return null;
  return (
    <PressHighlight
      accessibilityLabel="Review changes"
      onPress={handlePress}
      style={widgetStyle}
      testID="sos-toolbar-changes"
    >
      <ThemedGitCompare size={14} uniProps={mutedIcon} />
      <Text style={styles.widgetText}>Changes</Text>
      <DiffStat additions={diffStat.additions} deletions={diffStat.deletions} />
    </PressHighlight>
  );
}

function NewAgentButton() {
  const actions = useActionRegistry();
  const handlePress = useCallback(
    () => actions.dispatch("paseo/workspace.tab.target.agent"),
    [actions],
  );
  return (
    <PressHighlight accessibilityLabel="New agent" onPress={handlePress} style={widgetStyle}>
      <ThemedPlus size={14} uniProps={foregroundIcon} />
      <Text style={styles.widgetText}>New agent</Text>
    </PressHighlight>
  );
}

// SOS: Air's Agent Sessions counters: input required, in progress, unread. Each count uses the
// mark its rows show in the sidebar (`air-status.tsx`); a zero stays, dimmed, as in Air. Failed
// and waiting on background work are Paseo's own states, so they join only while they apply.
function AgentStatusWidget() {
  const counts = useSosAgentCounts();
  return (
    <View style={styles.statusWidget}>
      <StatusCounter bucket="needs_input" count={counts.waiting} label="waiting for input" />
      <StatusCounter bucket="running" count={counts.running} label="in progress" />
      {counts.background > 0 ? (
        <StatusCounter
          bucket="waiting"
          count={counts.background}
          label="waiting for background work"
        />
      ) : null}
      <StatusCounter bucket="attention" count={counts.unread} label="unread" />
      {counts.failed > 0 ? (
        <StatusCounter bucket="failed" count={counts.failed} label="failed" />
      ) : null}
    </View>
  );
}

function StatusCounter({
  bucket,
  count,
  label,
}: {
  bucket: "needs_input" | "running" | "waiting" | "attention" | "failed";
  count: number;
  label: string;
}) {
  const description = `${count} ${count === 1 ? "agent" : "agents"} ${label}`;
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <View
          style={[styles.statusSegment, count === 0 && styles.statusSegmentEmpty]}
          accessibilityLabel={description}
          testID={`sos-status-counter-${bucket}`}
        >
          {bucket === "running" && count === 0 ? (
            <View style={styles.idleSpinner} />
          ) : (
            <SosAirStatusGlyph bucket={bucket} />
          )}
          <Text style={styles.counterText}>{count}</Text>
        </View>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="center" offset={6}>
        <Text style={styles.tooltipText}>{description}</Text>
      </TooltipContent>
    </Tooltip>
  );
}

const styles = StyleSheet.create((theme) => ({
  toolbar: {
    position: "relative",
    height: SOS_TOOLBAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  spacer: {
    flex: 1,
  },
  rightSlot: {
    flexDirection: "row",
    alignItems: "center",
  },
  widget: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 6,
    minWidth: 0,
  },
  branchWidget: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingLeft: 8,
    minWidth: 0,
    flexShrink: 1,
  },
  projectName: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  badgeTextSmall: {
    fontSize: 9,
    fontWeight: "700",
  },
  widgetText: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.base,
  },
  iconButton: {
    position: "relative",
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  hovered: {
    backgroundColor: theme.colors.interactionHighlight,
  },
  statusWidget: {
    flexDirection: "row",
    alignItems: "center",
    height: 28,
    marginRight: 6,
  },
  statusSegment: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: "100%",
    paddingHorizontal: 6,
  },
  statusSegmentEmpty: {
    opacity: 0.45,
  },
  // A zero "in progress" is a still arc: a turning one would claim something is running.
  idleSpinner: {
    width: 12,
    height: 12,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.foregroundMuted,
    borderTopColor: "transparent",
  },
  tooltipText: {
    color: theme.colors.popoverForeground,
    fontSize: theme.fontSize.sm,
  },
  counterText: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.base,
    fontVariant: ["tabular-nums"],
  },
}));
