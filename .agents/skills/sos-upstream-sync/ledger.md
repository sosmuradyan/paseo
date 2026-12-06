# Sos changes on top of upstream Paseo

Base tag: `v0.19.2`

v0.19.2 sync (2026-12-06): ported as one diff instead of a rebase (every hooked file had been
rewritten upstream). Kept 1 and 2. Same day: the `paseo-sos` plugin folded into the fork (3, 4)
and the Air composer added (5).

Every Sos change, the upstream files it hooks, and when to drop it. Update this file in the same
commit as the change. "Drop when" names the upstream feature that would replace ours.

## 1. Separate "Paseo Sos" desktop app

Runs beside the official Paseo, never updates itself, leaves the daemon to the official app.

- Files: `packages/desktop/electron-builder.yml` (appId `sh.paseo.desktop.sos`, display name,
  no `paseo://` handler), `packages/desktop/src/main.ts` (`APP_NAME` "Paseo Sos" → own userData),
  `packages/desktop/src/settings/desktop-settings.ts` (`manageBuiltInDaemon: false`),
  `packages/desktop/src/features/auto-updater.ts` (`isPackaged: () => false`).
- Watch: electron-builder config, after-pack scripts, desktop settings schema, auto-updater.
- Drop when: never. This is what makes the fork a separate app.

## 2. WebStorm Islands shell (Electron desktop only)

Code in `packages/app/src/sos/`. Switched on by `sos/shell-enabled.ts` (Electron, not compact).

- Upstream hooks: `app/_layout.tsx` (SosShell, SosIsland), `components/left-sidebar.tsx`
  (SosWorkspacesHeader replaces nav rows and footer), `components/split-container.tsx` (the
  workspace column is one island; since v0.19 the Explorer is an ordinary pane inside it), `screens/workspace/workspace-screen.tsx`
  (SosWorkspaceHeader portals header actions into the toolbar),
  `screens/workspace/workspace-desktop-tabs-row.tsx` (tab pill styles).
- Parts:
  - Toolbar (`toolbar.tsx`): project and branch widgets, agent run counts, New agent,
    Notifications, Search, Settings, plus the workspace header actions including upstream's
    Explorer toggle. Drop a widget when upstream's header shows the same thing.
  - Left stripe (`tool-stripes.tsx`, 32px): Workspaces, History, Schedules, Plugins, Help.
    No right stripe.
  - Notifications bell (`notifications.tsx`): agents needing attention. Drop when upstream ships
    its own attention inbox or notification center.
  - Status bar (`status-bar.tsx`): breadcrumb, working timer, usage meters (`usage/queries`
    `useHostUsage`, one summary window per report), host, version.
    Drop parts upstream shows elsewhere.
  - Islands, tab pills, project glow (`island.tsx`, `tab-styles.ts`, `shell-css.tsx`, `color.ts`).
  - Sidebar rows (`shell-css.tsx`): compact height only. Upstream's hover chevron on the project
    icon and upstream's selected-row color stay; we add no chevron and no selection fill.
- `shell-css.tsx` keys on upstream test IDs. Check each still exists after a rebase:
  `agent-chat-scroll`, `message-input-root`, `sidebar-project-new-workspace-row-*`, `sidebar-project-row-*`,
  `sidebar-project-show-more-*`, `sidebar-project-workspace-list-scroll`, `sidebar-workspace-row-*`,
  `user-message`, `workspace-open-in-editor-caret`, `workspace-open-in-editor-primary`,
  `workspace-tabs-row`; also `data-paseo-markdown-tag="code"`.
- Watch: sidebar, workspace header, tabs row, split container, window chrome, explorer sidebar.

## 3. JetBrains Air chat, built in

The chat draws like JetBrains Air: agent steps as flat one-line rows that open to output or a
two-gutter diff, prompts as full-width cards, the task list as a "Plan" checklist, errors as one
red line. Code in `packages/app/src/sos/air/`, moved from the retired `paseo-sos` plugin. It runs
through upstream's plugin registry as the built-in plugin `sos-air` (no daemon install, no
execution approval); the daemon catalog's old `sos` entry is ignored.

- Upstream hooks: `plugins/registry.ts` (`withSosBuiltinPlugins`, approval bypass, setup passed
  to the evaluator), `plugins/evaluate.ts` (`builtinSetup` parameter skips bundle evaluation).
- File links open in a JetBrains IDE through upstream's desktop editor bridge
  (`sos/air/open-in-ide.ts`, `workspace/desktop-open-targets`).
- Watch: `PluginClientContext` timeline transformer and renderer API, tool-call `detail` types,
  `runPluginClientBundle` signature, registry `installCatalog` / `installPlugin`.
- Drop when: never; upstream will not ship the Air look. Drop a row type upstream draws the Air
  way itself.

## 4. JetBrains themes, Air Dark by default

`sos/themes.ts` (Air, Islands, JetBrains, Darcula, IntelliJ Light, High Contrast) are built-in
options in the theme catalog with the old plugin ids (`sos/theme/<id>`), so they exist before any
daemon connects. `sos/theme-default.ts` makes "auto" and a missing pick resolve to Air Dark. The
Electron window starts `#26282C` with `nativeTheme.themeSource = "dark"`.

- Upstream hooks: `plugins/themes/index.ts` (`getSosThemeOptions`, white text on accent for dark
  themes), `appearance/provider.tsx` (`resolveSosTheme`), desktop
  `window/window-manager.ts` (`resolveSystemWindowTheme`, `getWindowBackgroundColor`).
- Watch: theme catalog, `PluginThemeOption`, appearance provider, desktop window creation.
- Drop when: never.

## 5. JetBrains Air composer (Electron desktop only)

`sos/composer-air.tsx`. The box is flat with a 1px border that turns Air blue while typing; inside
it only `+`, the context ring, mic and a square Send (dim when empty). Model, effort and mode sit
under the box as plain text without carets or icons; realtime voice moves there too. The
workspace "+N −M" counts move from the pill over the composer to a toolbar "Changes" widget.

- Upstream hooks: `composer/input/input.tsx` (`useSosAirComposer`, `sosSendStandsIn`,
  `sosBoxStyles`, `sosToolbarControls`, `SosComposerFooter`, `sosDiscStyle` on
  `SendButtonTooltip`), `composer/agent-controls/index.tsx` (`sosAirPresentation`),
  `composer/agent-controls/control.tsx` (no glyph on labelled controls),
  `panels/agent-tracks.tsx` (diff pill hidden), `sos/toolbar.tsx` (`ChangesWidget`).
- Watch: MessageInput toolbar and primary action, control presentation and density, agent
  tracks, `useVisibleWorkspaceDiffStat`, `openComposerChanges`.
- Idle Send and voice mode are styled in `sos/shell-css.tsx`: the idle Send is a solid dim square
  with a faint arrow (Air #212326 / #606268); voice mode stays, drawn flat in the footer
  (`sos-composer-footer-trailing`). Keep every Paseo control (mic, voice mode); see `CLAUDE.md`.
- Drop when: never.

## 7. JetBrains Air notification sounds (macOS desktop)

`packages/desktop/src/sos/air-sounds.ts`: finished, failed and needs-permission notifications play
Air's `airTaskComplete`, `airTaskError` and `airInputRequired`, read at runtime from the Air plugin
of an installed JetBrains IDE and cached in userData (never committed). No IDE: default sound.

- Upstream hooks: `packages/desktop/src/features/notifications.ts` (`playAirSound`, `silent`).
- Watch: the notification IPC handler, `data.reason` in `agent-attention-notification.ts`, the
  Air plugin jar path.
- Drop when: never.

## 6. Fork rule in CLAUDE.md: keep every Paseo feature

A "Sos fork" section near the top of `CLAUDE.md` (`AGENTS.md` is a symlink to it): copy the
JetBrains design, never remove a Paseo feature because JetBrains lacks it.

- Upstream hooks: `CLAUDE.md` (the section right after "Supported agents").
- Watch: upstream rewrites of the top of `CLAUDE.md`; re-add the section if a rebase drops it.
- Drop when: never.
