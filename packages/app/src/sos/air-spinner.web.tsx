import { memo } from "react";
import { StyleSheet as RNStyleSheet, View } from "react-native";
import { useIndicatorMotion } from "@/components/indicator-motion";
import { type IndicatorLoop, useIndicatorLoop } from "@/components/indicator-motion/loop.web";
import { STATUS_RING_PERIOD_MS, STATUS_RING_STEPS } from "@/components/status-ring/geometry";
import { SOS_AIR_GLYPH_SIZE, airSpinnerStyles } from "./air-spinner-styles";

// SOS: Air's running mark, an open arc turning on its own. It shares Paseo's ring clock and
// step grid (see docs/running-indicators.md), so it turns in step with every other loader and
// stops under reduced motion or when the window is hidden.
const TURNING: IndicatorLoop = {
  keyframes: [
    { transform: "rotate(0deg)", easing: `steps(${STATUS_RING_STEPS})` },
    { transform: "rotate(360deg)" },
  ],
  durationMs: STATUS_RING_PERIOD_MS,
  phase: "shared",
};

export const SosAirSpinner = memo(function SosAirSpinner() {
  const moving = useIndicatorMotion() === "moving";
  const rotatorRef = useIndicatorLoop(moving ? TURNING : null);
  return (
    <View style={airSpinnerStyles.frame} testID="sos-air-spinner">
      <View ref={rotatorRef} style={rotatorStyles.rotator}>
        <View style={airSpinnerStyles.arc} />
      </View>
    </View>
  );
});

// Plain React Native on the node the loop drives, the theme-tracked colour one level in; the
// same split as `status-ring/frame.tsx` (docs/unistyles.md).
const rotatorStyles = RNStyleSheet.create({
  rotator: { width: SOS_AIR_GLYPH_SIZE, height: SOS_AIR_GLYPH_SIZE },
});
