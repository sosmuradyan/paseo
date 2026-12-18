---
name: adapt-paseo
description: Update the Paseo Sos fork (branch `sos`) to the newest Paseo release and adapt it to the JetBrains redesign. Takes every upstream feature; UI features get restyled to the shell, never hidden. Resolves conflicts, builds and installs "Paseo Sos.app". Runs daily on its own (Paseo schedule "Adapt Paseo — daily", 07:30) and on demand. Use when Sos says "adapt paseo", "update paseo", "sync paseo", "new paseo version", "paseo released", "upstream sync", "/adapt-paseo" or "/sos-upstream-sync".
user-invocable: true
---

# Adapt Paseo

The fork lives in `~/Documents/Code/personal/paseo`, branch `sos`, remote `origin` (Sos's fork) and
`upstream` (getpaseo/paseo). [ledger.md](ledger.md) lists every Sos change, the upstream files it
hooks, and when to drop it. Read it first; it is the source of truth for what "ours" means.

## The policy

- **Take every upstream feature.** New features, fixes, settings and providers all come in.
- **Non-UI changes** (daemon, protocol, CLI, providers, performance): take as they are.
- **UI changes**: keep them, then make them fit the shell (WebStorm Islands, JetBrains Air) through
  `sos/shell-css.tsx`, a style hook or a small `// SOS:` branch. Never hide or drop an upstream
  control because JetBrains lacks it; see the "Sos fork" rules in `CLAUDE.md`.
- **Upstream now does a job one of ours does**: take theirs, drop ours (code, hooks, ledger entry)
  in one commit `sos: drop <feature>, upstream ships <their feature>`. When it is a partial
  overlap or Sos would notice a difference, keep both working and put the question in the report.

## Who answers

- **Sos ran it** ("adapt paseo"): go straight through. Show him only Drop or partial-overlap
  decisions before you commit them.
- **Scheduled run** (the prompt says "scheduled"): nobody answers. Never wait on a question.
  Make the safe choice (keep upstream's feature and ours both working), finish, and list the
  question in the report.

## 1. Is there anything new?

1. `git fetch upstream --tags` and `git fetch origin`.
2. Target = the newest stable upstream tag:
   `git tag -l 'v*' --sort=-v:refname | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | head -1`.
   Stable tags only (`vX.Y.Z`) unless Sos asks for a beta. Never merge `upstream/main`.
3. Base = `Base tag` in the ledger. If target is not newer than base, report
   "Paseo Sos is current at <base>" and stop. Most daily runs end here.
4. Paseo Sos is the only Paseo on this Mac and runs its own daemon on 6767. A new version replaces
   that daemon when the app opens, which stops every running agent, this one included. That is why
   the install is the last step (section 7), after everything is pushed.

## 2. Preflight

1. `git status --short --branch` in the checkout. On `sos` and clean: go on. Dirty or on another
   branch: a scheduled run stops and reports what is in the way; when Sos ran it, ask.
2. `git pull --ff-only origin sos`.
3. `git switch -c adapt-<target> sos`.

## 3. Read what upstream changed

1. `git diff <base> <target> -- CHANGELOG.md` for the release notes.
2. `git log --oneline <base>..<target>`; grep it for each ledger entry's watch words.
3. `git diff --stat <base> <target> -- <every upstream file the ledger hooks>`. A hooked file
   that changed is where conflicts and silent breakage come from.
4. For each `shell-css.tsx` selector, check the `data-testid` still exists in the target:
   `git grep -n '<testid>' <target> -- packages/app/src`. A missing test ID means the CSS rule
   stops matching silently; find the new ID and update the selector.
5. List the UI upstream added on the surfaces the shell restyles (sidebar, workspace header,
   tabs, chat rows, composer, toolbar, status bar, settings): new buttons, menu items, rows,
   states. Each one must show and work in the fork after section 5.

Then decide per ledger entry: **Keep** (untouched upstream), **Adapt** (port ours onto their new
code), **Drop** (upstream does the same job), or **Ask** (partial overlap). Write the table down;
it goes in the report.

## 4. Merge

1. `git merge --no-ff <target> -m "sos: adapt Paseo <target>"`. Merging, not rebasing, keeps
   `sos` fast-forward only: no force push ever.
2. Conflicts: keep upstream's logic and re-apply our hook on top. Our hooks are small and marked
   `// SOS:` or `// sos:`; most of our code lives in `packages/app/src/sos/`. When upstream
   rewrote a hooked file, port the hook onto the new file (as the v0.19.2 sync did).
3. `npm install` at the repo root when `package-lock.json` changed.
4. Apply the Drop and Adapt decisions, then restyle the new UI from step 3.5, each as its own
   `sos:` commit.

## 5. Check and build

1. `npm run typecheck` and `npm run lint`. If typecheck fails across packages, run
   `npm run build:client` or `npm run build:server` first (see `CLAUDE.md`).
2. Run only the test files for what you touched: `npx vitest run <file> --bail=1`. Never the full
   suite.
3. `npm run build:desktop` (several minutes). The build is the gate.
4. Try the new daemon beside the live one, in a throwaway home: `config.json` with
   `{"version":1,"daemon":{"listen":"127.0.0.1:16767","relay":{"enabled":false}}}`, then the build's
   `Contents/Resources/bin/paseo daemon start --home <tmp>`, `daemon status --home <tmp> --json`
   (version, providers, no errors in `<tmp>/daemon.log`), `daemon stop --home <tmp>`. Never point it
   at `~/.paseo`, and unset the `PASEO_*` variables first.

If any step fails and you cannot fix it: leave `sos` and the installed app as they were, push the
`adapt-<target>` branch to `origin` so the work is kept, and report what failed.

## 6. Finish

1. Update [ledger.md](ledger.md): new `Base tag`, a line for this sync (date, kept / adapted /
   dropped), new watch words.
2. Commit the ledger, then `git switch sos && git merge --ff-only adapt-<target> && git push origin sos`.
3. Delete `adapt-<target>` locally (and on `origin` if you pushed it), remove other branches and
   worktrees merged into `sos`, `git worktree prune`. Ask before deleting anything not merged.

## 7. Install, then look

1. Run `.agents/skills/adapt-paseo/install.sh`. It returns at once and works in the background: for
   a new version it waits until no other agent is running (up to 2 hours), then installs and
   reopens the app and checks the daemon. The result is the last line of
   `/tmp/paseo-sos-install.log`; the previous app stays in `/tmp/paseo-sos-previous`.
2. New version: write the report now, because the daemon restart ends this agent. At most 15 plain
   lines: target tag, what upstream shipped that Sos will see, the Keep/Adapt/Drop table, new UI
   restyled, build result, open questions, and that the install is running and ends this chat.
3. Same version (a fork-only change): the daemon stays up. Wait for `RESULT ok`, then do step 4.
4. The look, at once for the same version, or when Sos writes again after a new version (cua-driver
   `list_windows` + `get_window_state` on "Paseo Sos", or `screencapture -x`): toolbar and its status
   counters, left stripe, status bar, tabs, sidebar status marks, a chat with tool calls, the bell
   menu. Check the features: hover one of your messages (time, Rewind, Copy), sidebar footer (Usage,
   Hosts), workspace menu in the toolbar, composer controls, and every new UI item from step 3.5.
   Fix what is off as its own `sos:` commit, rebuild and run the install script again.

## Daily run

A Paseo schedule, "Adapt Paseo — daily" (id `8be3dfdd`), runs this skill every day at 07:30
Europe/Madrid: a new Claude Opus 5.5 agent, effort medium, in this repo (local, no worktree). It
runs on the Mac's Paseo daemon, which can build and install the macOS app. Each run stays in the
sidebar as its own agent; its last message is the report.

- See it, run it now, pause it or change it: Paseo → Schedules, or the Paseo MCP tools
  `inspect_schedule`, `run_schedule_once`, `pause_schedule`, `update_schedule`.

Outside syncs, the same rule holds for every fork change: commit, merge into `sos`, push, and
clean up branches and worktrees without asking (see "Sos fork: finish every change without asking"
in `CLAUDE.md`).
