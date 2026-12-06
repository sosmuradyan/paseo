import type { PluginThemeContribution } from "@getpaseo/plugin";

// SOS: JetBrains themes built into Paseo Sos (they used to come from the paseo-sos plugin, which
// arrived only after the daemon connected, so every launch flashed the light theme first).
type SosThemeContribution = PluginThemeContribution<string>;

/** The theme Paseo Sos uses unless another one is picked in Settings → Appearance. */
export const SOS_DEFAULT_THEME_ID = "jetbrains-air-dark";

// Colors come from JetBrains' own theme files in intellij-community,
// platform/platform-resources/src/themes/: islands/ManyIslands{Dark,Light,Darcula}.theme.json,
// expUI/expUI_{dark,light}.theme.json, darcula.theme.json, intellijlaf.theme.json and
// islands/HighContrast.theme.json. Comments name the key each value is taken from.
export const SOS_THEMES: SosThemeContribution[] = [
  // JetBrains Air. Light values are sampled from JetBrains' Air help screenshots (session view,
  // agent steps, "Make edits?" card); dark follows the Islands Dark palette Air ships with.
  {
    id: "jetbrains-air-dark",
    name: "Air Dark",
    appearance: "dark",
    // Sampled from JetBrains' dark Air help screenshots (air_start_code_review_dark.png,
    // air_attached_code_notes_dark.png): islands #191A1C on a #26282C frame, 1px #323438
    // borders, #D1D3D9 text, #9FA2A8 secondary and #73767C tertiary text.
    colors: {
      background: "#191A1C",
      foreground: "#D1D3D9",
      raised: "#26282C",
      control: "#27282A",
      border: "#323438",
      accent: "#548AF7",
      mutedForeground: "#9FA2A8",
      ring: "#5A5D63",
      sidebar: "#191A1C",
      sidebarHover: "#25272A",
      sidebarSelected: "#33353B",
      surface3: "#393B40",
      surface4: "#43454A",
      foregroundExtraMuted: "#73767C",
    },
  },
  {
    id: "jetbrains-air-light",
    name: "Air Light",
    appearance: "light",
    colors: {
      background: "#FFFFFF",
      foreground: "#000000",
      raised: "#F7F8FA",
      control: "#F0F1F4",
      border: "#DFE1E5",
      accent: "#3574F0",
      mutedForeground: "#6C707E",
      ring: "#A8ADBD",
      sidebar: "#F7F8FA",
      sidebarHover: "#EBECF0",
      sidebarSelected: "#E8EEFB",
      surface3: "#E4E6EB",
      surface4: "#D3D5DB",
      foregroundExtraMuted: "#A8ADBD",
    },
  },
  {
    id: "jetbrains-islands-dark",
    name: "Islands Dark",
    appearance: "dark",
    colors: {
      background: "#191A1C", // tool-window-bg
      foreground: "#D1D3D9", // text-default
      raised: "#26282C", // popup-bg
      control: "#33353B", // gray-40
      border: "#40434A", // control-border
      // Lighter than JetBrains' blue-90 (#538AF9) by Sos's choice. Paseo puts the background
      // color on accent buttons as text; #191A1C on #6FA4FF still reads clearly.
      accent: "#6FA4FF",
      mutedForeground: "#9FA2A8", // text-muted
      ring: "#73767C", // text-secondary
      sidebar: "#131416", // main-window-bg, the gap around the islands
      sidebarHover: "#26282C", // list hover
      sidebarSelected: "#2E436E", // list selection
      surface3: "#393B40",
      surface4: "#43454A",
      foregroundExtraMuted: "#6F737A", // disabled / hint text
    },
  },
  {
    id: "jetbrains-islands-light",
    name: "Islands Light",
    appearance: "light",
    colors: {
      background: "#FFFFFF", // tool-window-bg
      foreground: "#000000", // text-default
      raised: "#F7F8F9", // dialog-bg
      control: "#E9EAEE", // main-window-bg
      border: "#DDDFE4", // gray-140
      accent: "#3871E1", // control-brand-bg
      mutedForeground: "#5F6269", // text-muted
      ring: "#8B8E94", // gray-90
      sidebar: "#E9EAEE", // main-window-bg
      sidebarHover: "#DFE1E5", // list hover
      sidebarSelected: "#D4E2FF", // list selection
      surface3: "#DFE1E5",
      surface4: "#D3D5DB",
      foregroundExtraMuted: "#8B8E94", // disabled / hint text
    },
  },
  {
    id: "jetbrains-islands-darcula",
    name: "Islands Darcula",
    appearance: "dark",
    colors: {
      background: "#2B2B2B", // ToolWindow.background
      foreground: "#BBBBBB", // Label.foreground (Darcula)
      raised: "#333333", // Popup.background
      control: "#3C3F41", // MainWindow.background
      border: "#404040", // Borders.color
      accent: "#589DF6", // Link.activeForeground
      mutedForeground: "#828282", // Label.infoForeground
      ring: "#5C5C5C", // Component.borderColor
      sidebar: "#3C3F41", // MainWindow.background
      sidebarHover: "#45494A", // list hover
      sidebarSelected: "#4B6EAF", // list selection
      surface3: "#4B4D4F",
      surface4: "#5A5D5F",
      foregroundExtraMuted: "#6E6E6E", // disabled / hint text
    },
  },
  {
    id: "jetbrains-dark",
    name: "JetBrains Dark",
    appearance: "dark",
    colors: {
      background: "#1E1F22", // Gray1, editor and borders
      foreground: "#DFE1E5", // *.foreground
      raised: "#2B2D30", // *.background, tool windows and popups
      control: "#393B40", // Gray3
      border: "#43454A", // Popup.borderColor
      // Blue8 instead of the button blue (Blue6 #3574F0): Paseo writes the background color
      // on accent fills, and #1E1F22 on #3574F0 is too dark to read.
      accent: "#548AF7",
      // Gray8 instead of *.infoForeground (#6F737A), which is too dim for Paseo's secondary text.
      mutedForeground: "#868A91",
      ring: "#5A5D63", // Gray6
      sidebar: "#2B2D30", // ToolWindow.background
      sidebarHover: "#393B40", // list hover
      sidebarSelected: "#2E436E", // list selection
      surface3: "#43454A",
      surface4: "#4E5157",
      foregroundExtraMuted: "#6F737A", // disabled / hint text
    },
  },
  {
    id: "jetbrains-light",
    name: "JetBrains Light",
    appearance: "light",
    colors: {
      background: "#FFFFFF", // Popup.background, editor
      foreground: "#000000", // *.selectionForeground
      raised: "#F7F8FA", // ToolWindow.background
      control: "#EBECF0", // *.borderColor
      border: "#DFE1E5", // *.selectionInactiveBackground
      accent: "#3574F0", // *.focusColor
      mutedForeground: "#818594", // *.infoForeground
      ring: "#A8ADBD", // *.disabledForeground
      sidebar: "#F7F8FA", // ToolWindow.background
      sidebarHover: "#EBECF0", // list hover
      sidebarSelected: "#D4E2FF", // list selection
      surface3: "#DFE1E5",
      surface4: "#D3D5DB",
      foregroundExtraMuted: "#A8ADBD", // disabled / hint text
    },
  },
  {
    id: "jetbrains-darcula",
    name: "Darcula",
    appearance: "dark",
    colors: {
      background: "#2B2B2B", // Islands Darcula ToolWindow.background (classic editor)
      foreground: "#BBBBBB", // Label.foreground
      raised: "#3C3F41", // Popup.background
      control: "#45494A", // TextField.background
      border: "#515151", // Separator.separatorColor
      accent: "#589DF6", // Link.activeForeground
      mutedForeground: "#787878", // Component.infoForeground
      ring: "#646464", // Component.borderColor
      sidebar: "#3C3F41", // MainWindow.background
      sidebarHover: "#45494A", // list hover
      sidebarSelected: "#4B6EAF", // list selection
      surface3: "#515151",
      surface4: "#5E6060",
      foregroundExtraMuted: "#6E6E6E", // disabled / hint text
    },
  },
  {
    id: "jetbrains-intellij-light",
    name: "IntelliJ Light",
    appearance: "light",
    colors: {
      background: "#FFFFFF", // contentBackground
      foreground: "#000000", // Label.foreground
      raised: "#F2F2F2", // panel (grey15)
      control: "#EBEBEB", // grey14
      border: "#D1D1D1", // border (grey09)
      accent: "#2470B3", // linkForeground
      mutedForeground: "#808080", // infoPanelForeground (grey02)
      ring: "#ABABAB", // Popup.borderColor (grey05)
      sidebar: "#F2F2F2", // panel
      sidebarHover: "#E6E6E6", // list hover
      sidebarSelected: "#DAE4F0", // list selection
      surface3: "#E0E0E0",
      surface4: "#D1D1D1",
      foregroundExtraMuted: "#ABABAB", // disabled / hint text
    },
  },
  {
    id: "jetbrains-high-contrast",
    name: "High Contrast",
    appearance: "dark",
    colors: {
      background: "#000000", // *.background
      foreground: "#FFFFFF", // *.foreground
      raised: "#1F1F1F", // Editor.background
      control: "#000080", // Popup.Header.activeBackground
      border: "#C4C4C4", // *.borderColor
      accent: "#1AEBFF", // *.focusColor
      mutedForeground: "#E0861F", // *.infoForeground
      ring: "#A6A6A6", // ScrollBar.Mac.thumbColor
      sidebar: "#000000", // *.background
      sidebarHover: "#1F1F1F", // list hover
      sidebarSelected: "#000080", // list selection
      surface3: "#2E2E2E",
      surface4: "#3D3D3D",
      foregroundExtraMuted: "#A6A6A6", // disabled / hint text
    },
  },
];
