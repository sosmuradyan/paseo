import Svg, { Path } from "react-native-svg";
import { withUnistyles } from "react-native-unistyles";
import { densityIconProps } from "@/styles/density";
import type { Theme } from "@/styles/theme";
import { mixHex } from "./color";

// SOS: JetBrains Air marks a project row in its session tree with the platform folder node
// (`expui/nodes/folder.svg`, Apache 2.0), not a colored letter tile. Fill and outline follow
// the theme: about JetBrains' #43454A / #CED0D6 on Air Dark.
const FOLDER_PATH =
  "M8.10584 4.34613L8.25344 4.5H8.46667H13C13.8284 4.5 14.5 5.17157 14.5 6V12.1333C14.5 12.9529 13.932 13.5 13.3667 13.5H2.63333C2.06804 13.5 1.5 12.9529 1.5 12.1333V3.86667C1.5 3.04707 2.06804 2.5 2.63333 2.5H6.1217C6.25792 2.5 6.38824 2.55557 6.48253 2.65387L8.10584 4.34613Z";

function FolderSvg({ size, fill, stroke }: { size: number; fill: string; stroke: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path d={FOLDER_PATH} fill={fill} stroke={stroke} />
    </Svg>
  );
}

const ThemedFolderSvg = withUnistyles(FolderSvg);
const folderColors = (theme: Theme) => ({
  fill: mixHex(theme.colors.surface0, theme.colors.foreground, 0.16),
  stroke: mixHex(theme.colors.surface0, theme.colors.foreground, 0.82),
});
// The sidebar's project icon size, so the folder takes the tile's place exactly.
const densityFolderProps = densityIconProps("md", folderColors);

/** The project mark in the shell: Air's grey folder in place of the colored initial tile. */
export function SosProjectFolderIcon({ size }: { size?: number }) {
  if (size === undefined) return <ThemedFolderSvg uniProps={densityFolderProps} />;
  return <ThemedFolderSvg size={size} uniProps={folderColors} />;
}
