import { useEffect } from "react";
import { withUnistyles } from "react-native-unistyles";
import { isWeb } from "@/constants/platform";
import { deriveIdentityColorName, identityColor } from "@/styles/identity-colors";
import type { Theme } from "@/styles/theme";
import { mixHex } from "./color";
import { SOS_ISLAND_RADIUS, SOS_TOOLBAR_HEIGHT } from "./metrics";

// SOS: JetBrains density for upstream screens the shell does not own. Every selector keys on
// upstream `data-testid` / ARIA attributes under `[data-sos-shell]`, never on component code or
// generated class names. When upstream renames a test ID the rule stops matching and that spot
// falls back to the stock look; a rebase never conflicts on it.
//
// Specificity: `[data-sos-shell] [data-testid…]` is (0,2,0), above Unistyles' (0,1,0) classes.
// `!important` only where upstream sets the same property inline.
const STYLE_ID = "sos-shell-css";

const WS_ROW = '[data-sos-shell] [data-testid^="sidebar-workspace-row-"]';
const PROJECT_ROW = '[data-sos-shell] [data-testid^="sidebar-project-row-"]';
const PROJECT_GROUP =
  '[data-sos-shell] [data-testid="sidebar-project-workspace-list-scroll"] [role="group"]';
const HAS_CHILD_ROWS =
  ':has([data-testid^="sidebar-workspace-row-"], [data-testid^="sidebar-project-new-workspace-row-"])';
// JetBrains marks the tool window holding keyboard focus: its stripe button turns solid accent.
const WORKSPACES_FOCUSED =
  '[data-sos-shell]:has([data-testid="sidebar-project-workspace-list-scroll"]:focus-within)';
const SETTINGS_NAV = '[data-sos-shell] [data-testid="settings-sidebar"]';
const SETTINGS_PANE = '[data-sos-shell] [data-testid="settings-detail-pane"]';
const FOCUSED_STRIPE = `${WORKSPACES_FOCUSED} [data-sos-stripe="workspaces"][data-sos-stripe-active="true"]`;

const RULES = `
/* Upstream panes paint the frame color as opaque squares behind the islands, so the glow stays
   inside the toolbar band; past it, it would outline those squares at the island corners. */
[data-sos-shell] {
  background-image: radial-gradient(760px 46px at 170px 0, var(--sos-project-glow), transparent);
  background-size: 100% ${SOS_TOOLBAR_HEIGHT}px;
  background-repeat: no-repeat;
}

${WS_ROW} {
  min-height: 26px !important;
  padding: 3px 8px 3px 10px !important;
  margin-bottom: 0 !important;
  border-radius: 5px !important;
  gap: 2px !important;
}
${FOCUSED_STRIPE} { background-color: var(--sos-accent) !important; }
:is(${FOCUSED_STRIPE}) svg [stroke]:not([stroke="none"]) { stroke: #ffffff; }
${WS_ROW}[aria-selected="true"] div[dir="auto"] { opacity: 1 !important; }

/* Upstream's project icon turns into the expand chevron on hover; no chevron of our own. */
${PROJECT_ROW} {
  min-height: 26px !important;
  padding: 3px 8px !important;
  margin-bottom: 0 !important;
  border-radius: 5px !important;
}
${PROJECT_ROW} > div > div:last-child > div[dir="auto"] {
  color: var(--sos-foreground) !important;
  font-weight: 500 !important;
}
/* Upstream ends every group with 14px, folded or not; folded projects sit at tree pitch here. */
${PROJECT_GROUP} { padding-bottom: 0 !important; }
${PROJECT_GROUP}${HAS_CHILD_ROWS} { padding-bottom: 6px !important; }

[data-sos-shell] [data-testid^="sidebar-project-show-more-"],
[data-sos-shell] [data-testid^="sidebar-project-new-workspace-row-"] {
  min-height: 26px !important;
  padding: 3px 8px 3px 10px !important;
  margin-bottom: 0 !important;
  border-radius: 5px !important;
}

[data-sos-shell] [data-testid="message-input-root"] > div:first-child {
  background-color: var(--sos-island) !important;
  border-radius: 10px !important;
}
[data-sos-shell] [data-testid="message-input-root"] > div:first-child:focus-within {
  border-color: var(--sos-composer-accent) !important;
}
/* Air's idle Send (composer-air.tsx owns the square and its blue): a solid dim square with a
   faint arrow, not a half-transparent one. The button itself stays unpainted, or its square
   corners show around the rounded square. */
[data-sos-shell] [data-testid="message-input-root"] [aria-label="Send message"][aria-disabled="true"] {
  opacity: 1 !important;
}
[data-sos-shell] [data-testid="message-input-root"] [aria-label="Send message"][aria-disabled="true"] > div {
  background-color: var(--sos-inline) !important;
}
[data-sos-shell] [data-testid="message-input-root"] [aria-label="Send message"][aria-disabled="true"] svg [stroke]:not([stroke="none"]) {
  stroke: var(--sos-faint);
}
/* Voice mode stays, drawn flat like Air's footer icons instead of a filled disc. */
[data-sos-shell] [data-testid="sos-composer-footer-trailing"] [role="button"] > div {
  background-color: transparent !important;
}

/* Your messages: one full-width filled block, no border; long ones fold (message.tsx). */
[data-sos-shell] [data-testid="user-message"] > div:first-child {
  flex: 1 1 auto !important;
  align-items: stretch !important;
}
[data-sos-shell] [data-testid="user-message"] > div > div:first-child {
  background-color: var(--sos-user-card) !important;
  border-radius: 10px !important;
  padding: 10px 14px !important;
}
/* A folded long message ends in upstream's EdgeFade (user-message/index.tsx), painted in
   surface3. Over the card's own fill that drew a grey band above "Show more"; fade into the
   card color instead. */
[data-sos-shell] [data-testid="user-message"] svg stop {
  stop-color: var(--sos-user-card);
}

/* Inline code: a quiet box with a hairline edge instead of a heavy grey fill. Code blocks tag
   their text "code" too, so skip anything inside a "pre" or it draws a box inside the block. */
[data-sos-shell] [data-paseo-markdown-tag="code"]:not([data-paseo-markdown-tag="pre"] *) {
  background-color: color-mix(in srgb, var(--sos-foreground) 7%, var(--sos-island)) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--sos-foreground) 12%, var(--sos-island));
  border-radius: 4px !important;
}

/* Settings the JetBrains way: a plain tree on the left (no icons, blue selection), and on the
   right a small breadcrumb title, titled separators instead of section labels, and rows
   without cards. The class names come from Unistyles "_web._classNames" on upstream's settings
   styles (styles/settings.ts, settings-section.tsx, page-layout, settings-screen.tsx). Sheets
   and dialogs that reuse those styles render outside the detail pane and keep the stock look. */
/* A selected row carries only the selected class (Unistyles keeps the last style's names). */
${SETTINGS_NAV} :is(.sos-settings-nav-item, .sos-settings-nav-selected) {
  min-height: 24px !important;
  padding: 2px 8px 2px 22px !important;
  border-radius: 4px !important;
}
${SETTINGS_NAV} :is(.sos-settings-nav-item, .sos-settings-nav-selected) > svg { display: none; }
${SETTINGS_NAV} :is(.sos-settings-nav-item, .sos-settings-nav-selected) div[dir="auto"] {
  color: var(--sos-foreground) !important;
}
${SETTINGS_NAV} .sos-settings-nav-selected { background-color: var(--sos-selection) !important; }
/* Text styles do not take Unistyles class names, so text is reached through its box. */
${SETTINGS_NAV} [data-sos-settings-nav-group] {
  color: var(--sos-foreground) !important;
  font-weight: 600 !important;
  padding: 4px 8px 2px !important;
}
${SETTINGS_PANE} .sos-page-content {
  align-self: flex-start !important;
  max-width: 860px !important;
  padding: 14px 24px 24px !important;
}
${SETTINGS_PANE} .sos-page-title-block { margin-bottom: 14px !important; }
${SETTINGS_PANE} .sos-page-title-block > div:first-child div[dir="auto"] {
  font-size: 13px !important;
  font-weight: 600 !important;
}
${SETTINGS_PANE} .sos-settings-section { margin-bottom: 20px !important; }
${SETTINGS_PANE} .sos-settings-header {
  margin-left: 0 !important;
  margin-bottom: 4px !important;
}
${SETTINGS_PANE} .sos-settings-header > :not(:first-child) { order: 2; }
${SETTINGS_PANE} .sos-settings-header::after {
  content: "";
  order: 1;
  flex: 1 1 0;
  height: 1px;
  background-color: var(--sos-border);
}
${SETTINGS_PANE} .sos-settings-header > div:first-child div[dir="auto"] {
  color: var(--sos-foreground) !important;
  font-size: 13px !important;
}
${SETTINGS_PANE} .sos-settings-card {
  background-color: transparent !important;
  border-width: 0 !important;
  border-radius: 0 !important;
  overflow: visible !important;
  padding-left: 18px !important;
}
${SETTINGS_PANE} .sos-settings-row-border { border-top-width: 0 !important; }
${SETTINGS_PANE} .sos-settings-row {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  min-height: 34px !important;
}

[data-sos-shell] [data-testid="workspace-tabs-row"] {
  border-top-left-radius: ${SOS_ISLAND_RADIUS}px;
  border-top-right-radius: ${SOS_ISLAND_RADIUS}px;
}
/* The close button's fade matches the focused tab pill (tab-styles.ts activeFocused). */
[data-sos-shell] [data-sos-tab-focused] stop {
  stop-color: color-mix(in srgb, var(--sos-accent) 27%, var(--sos-island));
}

[data-sos-toolbar] :has(> [data-testid="workspace-open-in-editor-primary"]) {
  border-color: transparent !important;
}
[data-sos-toolbar] [data-testid="workspace-open-in-editor-caret"] {
  border-left-color: transparent !important;
}

/* Window dragging: Electron subtracts every no-drag box from the toolbar's drag region, even
   boxes scrolled out of view above a list. The chat and the workspace list scroll their content
   up behind the toolbar and tab row, and their buttons (no-drag via index.html) killed dragging
   there. Nothing inside these lists sits under a drag region, so they never need no-drag. */
[data-testid="agent-chat-scroll"],
[data-testid="agent-chat-scroll"] *,
[data-testid="sidebar-project-workspace-list-scroll"],
[data-testid="sidebar-project-workspace-list-scroll"] * {
  -webkit-app-region: initial !important;
}

[data-sos-shell] ::selection { background: var(--sos-selection); }
[data-sos-shell] ::-webkit-scrollbar { width: 10px; height: 10px; }
[data-sos-shell] ::-webkit-scrollbar-track { background: transparent; }
[data-sos-shell] ::-webkit-scrollbar-thumb {
  background-color: var(--sos-scroll-thumb);
  border: 3px solid transparent;
  border-radius: 10px;
  background-clip: padding-box;
}
`;

// Sos keeps the message box edge and send button on JetBrains' blue-90 while the rest of
// Islands Dark uses the lighter #6FA4FF accent from the paseo-sos plugin.
const COMPOSER_ACCENT_BY_ACCENT: Record<string, string> = { "#6FA4FF": "#538AF9" };

interface ShellCssVars {
  surface: string;
  border: string;
  accent: string;
  foreground: string;
  muted: string;
}

function ShellCssVarsWriter({ surface, border, accent, foreground, muted }: ShellCssVars) {
  useEffect(() => {
    if (!isWeb || typeof document === "undefined") return;
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = RULES;
      document.head.appendChild(style);
    }
    const root = document.documentElement.style;
    // JetBrains selection-bg-active (#2A4371) is the accent at ~30% over the island.
    root.setProperty("--sos-selection", mixHex(surface, accent, 0.3));
    root.setProperty("--sos-foreground", foreground);
    root.setProperty("--sos-island", surface);
    root.setProperty("--sos-user-card", `color-mix(in srgb, ${foreground} 6%, ${surface})`);
    // JetBrains editor-bg-inline (#212326): a 3% lift off the island.
    root.setProperty("--sos-inline", mixHex(surface, foreground, 0.03));
    root.setProperty("--sos-border", border);
    root.setProperty("--sos-accent", accent);
    root.setProperty("--sos-composer-accent", COMPOSER_ACCENT_BY_ACCENT[accent] ?? accent);
    root.setProperty("--sos-muted", muted);
    // Air's idle Send arrow (#606268): about a third of the way from the island to the text.
    root.setProperty("--sos-faint", mixHex(surface, foreground, 0.36));
    root.setProperty("--sos-scroll-thumb", mixHex(surface, foreground, 0.16));
  }, [accent, border, foreground, muted, surface]);
  return null;
}

const ThemedShellCssVarsWriter = withUnistyles(ShellCssVarsWriter);
const cssVarsFromTheme = (theme: Theme): ShellCssVars => ({
  surface: theme.colors.surface0,
  border: theme.colors.border,
  accent: theme.colors.accent,
  foreground: theme.colors.foreground,
  muted: theme.colors.foregroundMuted,
});

/** Injects the shell stylesheet once and keeps its color variables on the active theme. */
export function SosShellCss() {
  return <ThemedShellCssVarsWriter uniProps={cssVarsFromTheme} />;
}

/**
 * JetBrains project-colored title bar: the current project's identity color glows from the
 * top-left corner behind the toolbar. With no project the variable is unset and the
 * gradient drops out.
 */
export function useSosProjectGlow(projectViewKey: string | null) {
  useEffect(() => {
    if (!isWeb || typeof document === "undefined" || !projectViewKey) return;
    const color = identityColor(deriveIdentityColorName(projectViewKey));
    const root = document.documentElement.style;
    root.setProperty("--sos-project-glow", `color-mix(in srgb, ${color} 60%, transparent)`);
    return () => {
      root.removeProperty("--sos-project-glow");
    };
  }, [projectViewKey]);
}
