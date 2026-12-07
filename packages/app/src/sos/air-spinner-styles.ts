import { StyleSheet } from "react-native-unistyles";

export const SOS_AIR_GLYPH_SIZE = 12;

export const airSpinnerStyles = StyleSheet.create((theme) => ({
  frame: {
    width: SOS_AIR_GLYPH_SIZE,
    height: SOS_AIR_GLYPH_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  // Three quarters of a circle with the top open, like Air's task spinner. Neutral, not blue:
  // in Air blue means unread finished work, and a working agent asks nothing of you.
  arc: {
    width: SOS_AIR_GLYPH_SIZE,
    height: SOS_AIR_GLYPH_SIZE,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.foregroundMuted,
    borderTopColor: "transparent",
  },
}));
