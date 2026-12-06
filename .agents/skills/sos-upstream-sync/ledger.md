# Sos changes on top of upstream Paseo

Base tag: `v0.19.2`

v0.19.2 sync (2026-12-06): ported as one diff instead of a rebase (every hooked file had been
rewritten upstream). Kept 1 and 2; dropped 3, see below.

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

## 3. Chat polish — dropped at v0.19.2

The `paseo-sos` plugin now draws chat in the JetBrains Air style (user messages, tool calls,
thinking, plans, errors) through timeline renderers, and upstream ships a Content width setting
(Settings → Appearance), so the fork no longer patches `message.tsx`, `tool-call-details.tsx`,
`agent-stream/view.tsx`, `markdown-styles.ts` or `MAX_CONTENT_WIDTH`. The inline-code rule in
`sos/shell-css.tsx` stays.

## 4. JetBrains Islands themes (separate repo)

`~/Documents/Code/personal/paseo-sos` plugin, `client.addTheme` with Islands Dark and Light.

- Watch: `packages/plugin` client API, `docs/plugins.md` theme section, `requirements.paseo`.
- Drop when: upstream ships the JetBrains Islands themes itself.
