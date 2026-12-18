# Sos changes on top of upstream Paseo

Base tag: `v0.21.6`

v0.21.6 sync (2026-12-18): merged. Kept 1, 4, 6, 7, 10, 11. Adapted 2 (shell frame in upstream's
`shell-layout` solver, Explorer dock island, History → Archived), 3, 5, 8 (new "waiting" state) and 9
(upstream's `useOpenNewWorkspace`, list fold). Dropped `sos/plugin-nav-rows.tsx`: upstream's own nav
rows now hold plugin items only. v0.19.2 sits on a release side branch, so files the fork never
touched also conflict: take the target's version of those whole, then port only the files in
`git diff --name-only <base> sos`.

v0.19.2 sync (2026-12-06): ported as one diff instead of a rebase (every hooked file had been
rewritten upstream). Kept 1 and 2. Same day: the `paseo-sos` plugin folded into the fork (3, 4)
and the Air composer added (5).

Every Sos change, the upstream files it hooks, and when to drop it. Update this file in the same
commit as the change. "Drop when" names the upstream feature that would replace ours.

## 1. Standalone "Paseo Sos" desktop app

The only Paseo on Sos's Mac (since 2026-12-18). Runs its own bundled daemon on 6767, as upstream's
app does, with the data in `~/.paseo`. Never updates itself: an official update would overwrite it.

- Files: `packages/desktop/electron-builder.yml` (appId `sh.paseo.desktop.sos`, display name), `packages/desktop/src/main.ts` (`APP_NAME` "Paseo Sos" → own userData),
  `packages/desktop/src/features/auto-updater.ts` (`isPackaged: () => false`).
- Saved settings matter here: `daemon.manageBuiltInDaemon` and `daemon.keepRunningAfterQuit` are both
  true in `~/Library/Application Support/Paseo Sos/desktop-settings.json`, so quitting the app to
  reinstall it does not stop agents. A version change does: the app replaces the daemon on launch.
- Watch: electron-builder config, after-pack scripts, desktop settings schema, auto-updater,
  `daemon/daemon-manager.ts` (`shouldRestartForVersion`), `daemon/quit-lifecycle.ts`.
- Drop when: never. This is what makes the fork a separate app.

## 2. WebStorm Islands shell (Electron desktop only)

Code in `packages/app/src/sos/`. Switched on by `sos/shell-enabled.ts` (Electron, not compact).

- Upstream hooks: `app/_layout.tsx` (SosShell, SosIsland, `sosFrame` in the shell intent),
  `shell-layout/types.ts` and `shell-layout/solver.ts` (`sosFrame`: the solver hands out exact
  widths, so it must subtract the stripe, gaps, toolbar and status bar in `SOS_SHELL_FRAME`, or tab
  rails come out too wide), `components/left-sidebar.tsx` (SosWorkspacesHeader replaces
  `SidebarTopChrome`, whose Search and New workspace it carries; upstream's plugin nav rows and
  footer stay), `components/sidebar/workspaces-section-header.tsx` (the section header shows below
  Pinned or while folded; its fold is also in our ⋮ menu), `components/split-container.tsx` (the
  workspace column is one island), `screens/workspace/explorer-sidebar.tsx` and
  `explorer-sidebar/frame.tsx` (the Explorer dock is its own island; the gap comes out of its
  width), `screens/workspace/workspace-screen.tsx`
  (SosWorkspaceHeader portals header actions into the toolbar's right slot and the workspace menu,
  `WorkspaceHeaderMenuDesktop`, into its left slot),
  `screens/workspace/workspace-desktop-tabs-row.tsx` (tab pill styles).
- Parts:
  - Toolbar (`toolbar.tsx`): project and branch widgets, agent run counts, New agent,
    Notifications, Search, Settings, plus the workspace header actions including upstream's
    Explorer toggle. Drop a widget when upstream's header shows the same thing.
  - Left stripe (`tool-stripes.tsx`, 32px): Workspaces, Archived, Schedules, Plugins, Help.
    No right stripe. Archived opens the command center's Archived tab (upstream 0.21 removed the
    History page). Workspaces and Schedules are one JetBrains tool-window group: one lit at a time.
    Opening Schedules hides the Workspaces panel and leaving brings it back; Workspaces on that
    page returns to the last workspace. Not lit in Settings.
  - Notifications bell (`notifications.tsx`): agents needing attention. Drop when upstream ships
    its own attention inbox or notification center.
  - Status bar (`status-bar.tsx`): breadcrumb, working timer, usage meters (`usage/queries`
    `useHostUsage`, one summary window per report), host, version.
    Drop parts upstream shows elsewhere.
  - Islands, tab pills, project glow (`island.tsx`, `tab-styles.ts`, `shell-css.tsx`, `color.ts`).
  - Project mark (`project-folder-icon.tsx`): Air's grey folder (JetBrains `expui/nodes/folder`)
    replaces the colored initial tile and uploaded icon in sidebar project rows
    (`components/sidebar/project-leading-visual.tsx`, `ProjectIcon`) and the status bar
    breadcrumb. The project's own icon still shows in project settings and the edit sheet.
  - Sidebar rows (`shell-css.tsx`): compact height only. Upstream's hover chevron on the project
    icon and upstream's selected-row color stay; we add no chevron and no selection fill.
- `shell-css.tsx` keys on upstream test IDs. Check each still exists after a rebase:
  `agent-chat-scroll`, `message-input-root`, `sidebar-project-new-workspace-row-*`, `sidebar-project-row-*`,
  `sidebar-project-show-more-*`, `sidebar-project-workspace-list-scroll`, `sidebar-workspace-row-*`,
  `user-message`, `workspace-open-in-editor-caret`, `workspace-open-in-editor-primary`,
  `workspace-tabs-row`; also `data-paseo-markdown-tag="code"`.
- Watch: sidebar, workspace header, tabs row, split container, window chrome, explorer sidebar,
  `shell-layout` (solver inputs, who reads `center.chrome.width`),
  `sidebarGroupStyles.block` (its bottom padding is overridden in `shell-css.tsx`).

## 11. JetBrains Settings look (Electron desktop only)

`sos/shell-css.tsx` (Settings block): the settings nav is a plain tree (no icons, blue
selection, group labels as tree parents); the detail pane has a small title, titled separators
instead of muted section labels, and rows without cards, left-aligned. Every control stays.

- Upstream hooks: Unistyles `_web._classNames` on `styles/settings.ts` (`sos-settings-section`,
  `-card`, `-row-border`), `components/settings/row-density.tsx` (`sos-settings-row`), `components/settings/headings/settings-section.tsx`
  (`sos-settings-header`), `components/page-layout/index.tsx` (`sos-page-content`,
  `sos-page-title-block`), `screens/settings-screen.tsx` (`sos-settings-nav-item`,
  `-nav-selected`, `dataSet` `sosSettingsNavGroup` on group labels); test IDs
  `settings-sidebar`, `settings-detail-pane`. Text styles do not take class names; reach text
  through its box.
- Watch: settings styles, `SettingsSection` header, `PageLayout`/`PageHeader` structure,
  `SidebarGroup`, sidebar item styles.
- Drop when: never.

## 3. Air chat look on Paseo's own rows

Your prompts draw as Air's full-width filled card through `sos/shell-css.tsx` (the
`user-message` rules; a folded long prompt's EdgeFade is recolored to the card, or it draws a
grey band above "Show more"); tool calls, thinking, the task list and errors are Paseo's own rows. The
earlier built-in `sos-air` plugin replaced those rows with timeline transformers and dropped
Rewind, message time, sender, non-image attachments, tool-call groups, open-file, Speak
messages, the Expand thinking setting and task activity. It was removed on 2026-12-06 (with its
`plugins/registry.ts` and `plugins/evaluate.ts` hooks); see the rule in `CLAUDE.md`.

- Upstream hooks: none beyond `shell-css.tsx` test IDs (`user-message`).
- Watch: `UserMessage` DOM structure in `components/message.tsx`.
- Drop when: never. Restyle further only through Paseo's own components.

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

## 8. Air session status marks (Electron desktop only)

`sos/air-status.tsx`, `sos/air-spinner*.ts(x)`. Paseo still decides each workspace's state
(`deriveAgentStateBucket`: needs_input, failed, running, waiting, attention, done); the sidebar row draws
it with Air's marks: open spinner (running), amber dashed circle (input required), red outlined
alert (failed), still grey dashed ring (waiting on background work), blue dot (unread), the agent's
logo muted (idle). The toolbar's run counts become
Air's Agent Sessions counters (input required, in progress, unread; waiting and failed while any), each with
a tooltip.

- Upstream hooks: `components/sidebar/sidebar-workspace-row-content.tsx` (`RowStatusIndicator`), `sos/use-shell-data.ts` (`unread`), `sos/toolbar.tsx` (`AgentStatusWidget`).
- Watch: `WorkspaceStatusIndicator`, `SidebarStateBucket` values, `workspaceAgentActivity` in the
  session store, `useProviderIcon`, indicator motion (`docs/running-indicators.md`).
- Drop when: never. Add a mark when upstream adds a state.

## 9. Air action row in the sidebar (Electron desktop only)

`sos/workspaces-header.tsx`. Under the "Workspaces" title sits Air's Agent Sessions action row:
a bordered "+ Workspace ▾" split button (main press = new workspace in the open project when
the host allows it, same rule as upstream's nav row; the caret menu adds "in another project" and
"Import session"), a bordered "Project" button (Add project), then display preferences and search
(command center). The ⋮ menu keeps Add project, Import session and Add host.

- Upstream hooks: `components/left-sidebar.tsx` (`SosWorkspacesHeader` props).
- Watch: `useOpenNewWorkspace` and `resolveOpenNewWorkspaceRoute` in `sidebar-nav-rows.tsx` (the
  main press calls the hook; the caret menu's wording copies the rule), `buildNewWorkspaceRoute`, `useHostFeature("workspaceMultiplicity")`, `setCommandCenterOpen`.
- Drop when: never.

## 10. Whole images in sent messages (Electron desktop only)

`sos/message-thumbnail.tsx`. An image you sent shows whole, up to 112 px high and 320 px wide at
its own aspect ratio, instead of upstream's 48 px cropped square. Clicking still opens the
lightbox. The composer tray keeps upstream's 48 px pills.

- Upstream hooks: `components/message.tsx` (`sosShell` in `LocalUserMessageImagePill` and
  `DaemonUserMessageImagePill`).
- Watch: `AttachmentThumbnail`, `useAttachmentPreviewUrl`, `MessagePreview` height cap (240 px).
- Drop when: upstream shows sent images whole.

## 6. Fork rule in CLAUDE.md: keep every Paseo feature

A "Sos fork" section near the top of `CLAUDE.md` (`AGENTS.md` is a symlink to it): copy the
JetBrains design, never remove a Paseo feature because JetBrains lacks it.

- Upstream hooks: `CLAUDE.md` (the section right after "Supported agents").
- Watch: upstream rewrites of the top of `CLAUDE.md`; re-add the section if a rebase drops it.
- Drop when: never.
