import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { WindowChromeRootRegion } from "@/utils/desktop-window";
import { SOS_ISLAND_GAP } from "./metrics";
import { SosShellCss } from "./shell-css";
import { SosStatusBar } from "./status-bar";
import { SosLeftStripe } from "./tool-stripes";
import { SosToolbar } from "./toolbar";

const SHELL_DATA_SET = { sosShell: "true" };

/**
 * The WebStorm frame: main toolbar on top, the tool-window stripe on the left edge, status
 * bar at the bottom. No right stripe: Notifications and the Explorer toggle sit in the toolbar. `children` is upstream's sidebar + content row, untouched. The
 * toolbar owns both top window corners, so nothing below it pads for traffic lights.
 * `data-sos-shell` scopes the shell stylesheet.
 */
export function SosShell({ children }: { children: ReactNode }) {
  return (
    <View style={styles.frame} dataSet={SHELL_DATA_SET}>
      <SosShellCss />
      <SosToolbar />
      <WindowChromeRootRegion corners="none">
        <View style={styles.body}>
          <SosLeftStripe />
          <View style={styles.content}>{children}</View>
        </View>
        <SosStatusBar />
      </WindowChromeRootRegion>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  frame: {
    flex: 1,
    backgroundColor: theme.colors.surface1,
  },
  body: {
    flex: 1,
    flexDirection: "row",
    minHeight: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    marginHorizontal: SOS_ISLAND_GAP,
  },
}));
