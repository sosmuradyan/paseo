import { router } from "expo-router";
import {
  ChevronDown,
  FolderPlus,
  Import,
  Minus,
  MoreVertical,
  Plus,
  Search,
  Server,
} from "lucide-react-native";
import { useCallback } from "react";
import { Text, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { SidebarDisplayPreferencesMenu } from "@/components/sidebar/display-preferences/menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { canCreateWorktreeForProjectKind } from "@/projects/host-projects";
import { useHostFeature } from "@/runtime/host-features";
import { useKeyboardShortcutsStore } from "@/stores/keyboard-shortcuts-store";
import { useWorkspace } from "@/stores/session-store-hooks";
import { PressHighlight } from "@/components/ui/press-highlight";
import { useActiveWorkspaceSelection } from "@/stores/navigation-active-workspace-store";
import { usePanelStore } from "@/stores/panel-store";
import { type SidebarGroupMode, useSidebarViewStore } from "@/stores/sidebar-view-store";
import type { Theme } from "@/styles/theme";
import { buildNewWorkspaceRoute } from "@/utils/host-routes";

const ThemedChevronDown = withUnistyles(ChevronDown);
const ThemedPlus = withUnistyles(Plus);
const ThemedMore = withUnistyles(MoreVertical);
const ThemedMinus = withUnistyles(Minus);
const ThemedFolderPlus = withUnistyles(FolderPlus);
const ThemedImport = withUnistyles(Import);
const ThemedServer = withUnistyles(Server);
const ThemedSearch = withUnistyles(Search);
const fgIcon = (theme: Theme) => ({ color: theme.colors.foreground });
const mutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundMuted });

const PLUS_ICON = <ThemedPlus size={14} uniProps={mutedIcon} />;
const FOLDER_PLUS_ICON = <ThemedFolderPlus size={14} uniProps={mutedIcon} />;
const IMPORT_ICON = <ThemedImport size={14} uniProps={mutedIcon} />;
const SERVER_ICON = <ThemedServer size={14} uniProps={mutedIcon} />;

const GROUP_MODES: { mode: SidebarGroupMode; label: string }[] = [
  { mode: "project", label: "Group by project" },
  { mode: "status", label: "Group by status" },
];

/**
 * JetBrains tool-window header for the Workspaces sidebar. It replaces upstream's nav rows,
 * section label and footer; every action still calls upstream's own handlers.
 * Below the title sits Air's action row ("New Session ▾ | Add Folder", filter, search):
 * here "+ Workspace ▾ | Project", display preferences and the command center.
 */
export function SosWorkspacesHeader({
  onAddProject,
  onImportSession,
  onAddHost,
}: {
  onAddProject: () => void;
  onImportSession: () => void;
  onAddHost: () => void;
}) {
  const selection = useActiveWorkspaceSelection();
  const workspace = useWorkspace(selection?.serverId ?? null, selection?.workspaceId ?? null);
  const groupMode = useSidebarViewStore((state) => state.groupMode);
  const setGroupMode = useSidebarViewStore((state) => state.setGroupMode);
  const hideSidebar = usePanelStore((state) => state.toggleDesktopAgentList);

  const setCommandCenterOpen = useKeyboardShortcutsStore((state) => state.setCommandCenterOpen);
  const supportsWorkspaceMultiplicity = useHostFeature(
    selection?.serverId ?? null,
    "workspaceMultiplicity",
  );
  // Same rule as upstream's "New workspace" nav row: start from the open project only when the
  // host can hold another workspace for it.
  const canUseProject = Boolean(
    workspace &&
    (supportsWorkspaceMultiplicity || canCreateWorktreeForProjectKind(workspace.projectKind)),
  );

  const openNewWorkspaceAnywhere = useCallback(() => {
    router.push(
      selection
        ? buildNewWorkspaceRoute({ serverId: selection.serverId })
        : buildNewWorkspaceRoute(),
    );
  }, [selection]);
  const openNewWorkspace = useCallback(() => {
    if (!selection || !workspace || !canUseProject) {
      openNewWorkspaceAnywhere();
      return;
    }
    router.push(
      buildNewWorkspaceRoute({
        serverId: selection.serverId,
        sourceDirectory: workspace.projectRootPath,
        projectId: workspace.projectId,
      }),
    );
  }, [selection, workspace, canUseProject, openNewWorkspaceAnywhere]);
  const openSearch = useCallback(() => setCommandCenterOpen(true), [setCommandCenterOpen]);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <DropdownMenu>
          <DropdownMenuTrigger style={titleStyle} accessibilityLabel="Workspaces view">
            <Text style={styles.title}>Workspaces</Text>
            <ThemedChevronDown size={14} uniProps={mutedIcon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="start" offset={4} width={200}>
            {GROUP_MODES.map(({ mode, label }) => (
              <GroupModeItem
                key={mode}
                mode={mode}
                label={label}
                selected={groupMode === mode}
                onSelectMode={setGroupMode}
              />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <View style={styles.spacer} />
        <DropdownMenu>
          <DropdownMenuTrigger style={iconStyle} accessibilityLabel="More workspace actions">
            <ThemedMore size={15} uniProps={mutedIcon} />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="end" offset={4} width={200}>
            <DropdownMenuItem leading={FOLDER_PLUS_ICON} onSelect={onAddProject}>
              Add project
            </DropdownMenuItem>
            <DropdownMenuItem leading={IMPORT_ICON} onSelect={onImportSession}>
              Import session
            </DropdownMenuItem>
            <DropdownMenuItem leading={SERVER_ICON} onSelect={onAddHost}>
              Add host
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <PressHighlight
          accessibilityLabel="Hide Workspaces"
          onPress={hideSidebar}
          style={iconStyle}
        >
          <ThemedMinus size={15} uniProps={mutedIcon} />
        </PressHighlight>
      </View>
      <View style={styles.actions}>
        <View style={styles.split}>
          <PressHighlight
            testID="sos-new-workspace"
            accessibilityLabel="New workspace"
            onPress={openNewWorkspace}
            style={splitMainStyle}
          >
            <ThemedPlus size={14} uniProps={fgIcon} />
            <Text style={styles.actionText} numberOfLines={1}>
              Workspace
            </Text>
          </PressHighlight>
          <View style={styles.splitDivider} />
          <DropdownMenu>
            <DropdownMenuTrigger style={splitCaretStyle} accessibilityLabel="New workspace options">
              <ThemedChevronDown size={14} uniProps={mutedIcon} />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" offset={4} width={230}>
              <DropdownMenuItem leading={PLUS_ICON} onSelect={openNewWorkspace}>
                {canUseProject ? "New workspace in this project" : "New workspace"}
              </DropdownMenuItem>
              <DropdownMenuItem leading={FOLDER_PLUS_ICON} onSelect={openNewWorkspaceAnywhere}>
                New workspace in another project…
              </DropdownMenuItem>
              <DropdownMenuItem leading={IMPORT_ICON} onSelect={onImportSession}>
                Import session
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </View>
        <PressHighlight
          testID="sos-add-project"
          accessibilityLabel="Add project"
          onPress={onAddProject}
          style={outlineStyle}
        >
          <ThemedFolderPlus size={14} uniProps={fgIcon} />
          <Text style={styles.actionText} numberOfLines={1}>
            Project
          </Text>
        </PressHighlight>
        <View style={styles.spacer} />
        <SidebarDisplayPreferencesMenu />
        <PressHighlight accessibilityLabel="Search" onPress={openSearch} style={iconStyle}>
          <ThemedSearch size={15} uniProps={mutedIcon} />
        </PressHighlight>
      </View>
    </View>
  );
}

function splitMainStyle({ hovered }: { hovered?: boolean }) {
  return [styles.splitMain, hovered && styles.hovered];
}

function splitCaretStyle({ hovered }: { hovered?: boolean }) {
  return [styles.splitCaret, hovered && styles.hovered];
}

function outlineStyle({ hovered }: { hovered?: boolean }) {
  return [styles.outline, hovered && styles.hovered];
}

function GroupModeItem({
  mode,
  label,
  selected,
  onSelectMode,
}: {
  mode: SidebarGroupMode;
  label: string;
  selected: boolean;
  onSelectMode: (mode: SidebarGroupMode) => void;
}) {
  const handleSelect = useCallback(() => onSelectMode(mode), [mode, onSelectMode]);
  return (
    <DropdownMenuItem onSelect={handleSelect} selected={selected} showSelectedCheck>
      {label}
    </DropdownMenuItem>
  );
}

function titleStyle({ hovered }: { hovered?: boolean }) {
  return [styles.titleButton, hovered && styles.hovered];
}

function iconStyle({ hovered }: { hovered?: boolean }) {
  return [styles.iconButton, hovered && styles.hovered];
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flexShrink: 0,
  },
  actions: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 8,
    paddingRight: 6,
    paddingBottom: 6,
  },
  split: {
    flexDirection: "row",
    alignItems: "stretch",
    height: 26,
    borderWidth: 1,
    borderColor: theme.colors.borderAccent,
    borderRadius: 6,
    overflow: "hidden",
    flexShrink: 1,
    minWidth: 0,
  },
  splitMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 8,
    paddingRight: 8,
    minWidth: 0,
    flexShrink: 1,
  },
  splitDivider: {
    width: 1,
    marginVertical: 5,
    backgroundColor: theme.colors.borderAccent,
  },
  splitCaret: {
    width: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  outline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 26,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: theme.colors.borderAccent,
    borderRadius: 6,
    flexShrink: 0,
  },
  actionText: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.sm,
  },
  header: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingLeft: 6,
    paddingRight: 6,
    flexShrink: 0,
  },
  titleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 26,
    paddingHorizontal: 6,
    borderRadius: theme.borderRadius.md,
  },
  title: {
    color: theme.colors.foreground,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
  },
  spacer: {
    flex: 1,
  },
  iconButton: {
    width: 24,
    height: 24,
    borderRadius: theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  hovered: {
    backgroundColor: theme.colors.interactionHighlight,
  },
}));
