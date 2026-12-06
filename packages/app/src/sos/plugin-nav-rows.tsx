import { useRef } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useVisibleSidebarNavItems } from "@/components/sidebar/sidebar-nav-rows";
import { PluginSidebarItem } from "@/plugins/sidebar-items";

/**
 * SOS: the shell moves the built-in nav rows (New workspace, History, Search, Schedules) to the
 * tool-window stripe and toolbar. Rows plugins add to the sidebar header have no other home, so
 * they stay at the top of the Workspaces tool window, in the user's order.
 */
export function SosPluginNavRows({ onBeforeNavigate }: { onBeforeNavigate?: () => void }) {
  const items = useVisibleSidebarNavItems();
  const groupRef = useRef<View | null>(null);
  const pluginItems = items.flatMap((item) => (item.kind === "plugin" ? [item] : []));
  if (pluginItems.length === 0) return null;
  return (
    <View ref={groupRef} collapsable={false} style={styles.group} testID="sos-plugin-nav-rows">
      {pluginItems.map((item) => (
        <PluginSidebarItem
          key={item.key}
          group={item.group}
          section="header"
          fallbackAnchorRef={groupRef}
          onBeforeNavigate={onBeforeNavigate}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: {
    paddingHorizontal: theme.spacing[2],
    paddingBottom: theme.spacing[1],
  },
}));
