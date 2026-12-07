import { memo } from "react";
import { View } from "react-native";
import { airSpinnerStyles } from "./air-spinner-styles";

// SOS: the shell only runs in Electron (`shell-enabled.ts`), which gets `air-spinner.web.tsx`.
// Native never shows the shell; this static arc only keeps the module resolvable there.
export const SosAirSpinner = memo(function SosAirSpinner() {
  return (
    <View style={airSpinnerStyles.frame} testID="sos-air-spinner">
      <View style={airSpinnerStyles.arc} />
    </View>
  );
});
