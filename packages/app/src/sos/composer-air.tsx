import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { ComposerControlPresentation } from "@/composer/agent-controls/layout";
import { useSosShellEnabled } from "./shell-enabled";

/**
 * SOS: the JetBrains Air composer (air_attached_code_notes_dark.png in the Air help). One flat
 * box with a 1px border that turns blue while typing; inside it only `+` on the left and the
 * context ring, mic and a square Send on the right. Model, effort and mode sit under the box as
 * plain text ("✳ Opus 5.5 High   Auto"). Paseo's extras (fast mode, features, realtime voice)
 * stay, drawn the same quiet way.
 */
export function useSosAirComposer(): boolean {
  return useSosShellEnabled();
}

/** Air draws no carets on the model, effort or mode text under the box. */
export function sosAirPresentation(
  presentation: ComposerControlPresentation,
  enabled: boolean,
): ComposerControlPresentation {
  return enabled ? { ...presentation, showCarets: false } : presentation;
}

/** Air keeps a disabled Send in place of Paseo's voice-mode disc (voice mode moves under the box). */
export function sosSendStandsIn(kind: string, enabled: boolean): boolean {
  return kind === "none" || (enabled && kind === "voiceMode");
}

/** Agent controls leave the box for the row under it. */
export function sosToolbarControls(enabled: boolean, controls: ReactNode): ReactNode {
  return enabled ? null : controls;
}

export function sosBoxStyles(enabled: boolean, focused: boolean): object[] {
  if (!enabled) return [];
  return focused ? [sosComposerStyles.box, sosComposerStyles.boxFocused] : [sosComposerStyles.box];
}

export function sosSendDiscStyle(enabled: boolean, idle: boolean): object | undefined {
  if (!enabled) return undefined;
  return idle ? sosComposerStyles.sendIdle : sosComposerStyles.send;
}

/** The row under the box: agent controls on the left, Paseo's voice mode on the right. */
export function SosComposerFooter({
  enabled,
  hidden,
  controls,
  trailing,
}: {
  enabled: boolean;
  hidden: boolean;
  controls: ReactNode;
  trailing: ReactNode;
}) {
  if (!enabled || hidden || (!controls && !trailing)) return null;
  return (
    <View style={styles.footer} testID="sos-composer-footer">
      <View style={styles.footerControls}>{controls}</View>
      {trailing ? (
        <View style={styles.footerTrailing} testID="sos-composer-footer-trailing">
          {trailing}
        </View>
      ) : null}
    </View>
  );
}

const AIR_BLUE_DARK = "#3871E1";

export const sosComposerStyles = StyleSheet.create((theme) => {
  const blue = theme.colorScheme === "dark" ? AIR_BLUE_DARK : theme.colors.accent;
  return {
    box: {
      backgroundColor: theme.colors.surface0,
      borderColor: theme.colors.border,
      borderRadius: 8,
    },
    // Air's focused box has a 2px blue edge; the outer pixel is a shadow so text never moves.
    boxFocused: {
      borderColor: blue,
      boxShadow: `0 0 0 1px ${blue}`,
    },
    send: {
      borderRadius: 6,
      backgroundColor: blue,
    },
    // Air keeps the square in place with nothing to send: a dim square, not a faded blue one.
    sendIdle: {
      borderRadius: 6,
      backgroundColor: theme.colors.surface2,
      opacity: 1,
    },
  };
});

const styles = StyleSheet.create((theme) => ({
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 28,
    marginTop: theme.spacing[1],
    paddingHorizontal: theme.spacing[1],
  },
  footerControls: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  footerTrailing: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
  },
}));
