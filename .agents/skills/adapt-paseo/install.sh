#!/bin/bash
# Installs the freshly built Paseo Sos and reopens it. A new version replaces the daemon, which stops
# every running agent, so the work runs detached from the caller and waits for other agents first.
#
#   install.sh [--now]      --now: do not wait for other running agents
#
# Progress and result: /tmp/paseo-sos-install.log (last line "RESULT ok" or "RESULT failed: ...").
set -uo pipefail

REPO=$(cd "$(dirname "$0")/../../.." && pwd -P)
BUILD="$REPO/packages/desktop/release/mac-arm64/Paseo.app"
APP="/Applications/Paseo Sos.app"
BACKUP="/tmp/paseo-sos-previous/Paseo Sos.app"
LOG=/tmp/paseo-sos-install.log
WAIT_MINUTES=120

if [ "${1:-}" != "--detached" ]; then
  : >"$LOG"
  # Double fork into a new session: the daemon restart would otherwise take this script down.
  /usr/bin/perl -MPOSIX -e 'exit 0 if fork; POSIX::setsid(); exit 0 if fork; exec @ARGV' \
    /bin/bash "$0" --detached "${1:-}" "${PASEO_AGENT_ID:-}" </dev/null >>"$LOG" 2>&1
  echo "Installing in the background. Result: $LOG"
  exit 0
fi

NOW=${2:-}
SELF=${3:-}
unset PASEO_AGENT_ID PASEO_HOME PASEO_LISTEN PASEO_CLI

say() { echo "$(date +%H:%M:%S) $*"; }
fail() { say "RESULT failed: $*"; exit 1; }
version() { /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$1/Contents/Info.plist" 2>/dev/null; }
cli() { "$APP/Contents/Resources/bin/paseo" "$@"; }
app_running() { pgrep -f "^$APP/Contents/MacOS/" >/dev/null; }
daemon_version() {
  cli daemon status --json 2>/dev/null |
    /usr/bin/python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("daemonVersion") if d.get("localDaemon")=="running" else "")' 2>/dev/null
}
other_agents() {
  cli ls --json 2>/dev/null | /usr/bin/python3 -c '
import json, sys
print(sum(a["status"] in ("running", "initializing") and a["id"] != sys.argv[1] for a in json.load(sys.stdin)))' "$SELF" 2>/dev/null
}

codesign --verify --deep "$BUILD" || fail "the build is missing or its signature is broken"
NEW=$(version "$BUILD")
RUNNING=$(daemon_version)
say "installing $NEW over $(version "$APP"); daemon is ${RUNNING:-not running}"

# The same version keeps the daemon, so agents are not affected.
if [ -n "$RUNNING" ] && [ "$RUNNING" != "$NEW" ] && [ "$NOW" != "--now" ]; then
  deadline=$((SECONDS + WAIT_MINUTES * 60))
  until [ "$(other_agents)" = 0 ]; do
    [ $SECONDS -lt $deadline ] || fail "other agents were still running after $WAIT_MINUTES minutes; nothing changed"
    sleep 15
  done
  # The calling agent gets time to send its report before the daemon goes down.
  sleep 60
fi

rm -rf "$BACKUP" && mkdir -p "$(dirname "$BACKUP")" && ditto "$APP" "$BACKUP" || fail "could not back up the installed app"
osascript -e 'tell application id "sh.paseo.desktop.sos" to quit' >/dev/null 2>&1
for _ in $(seq 60); do app_running || break; sleep 1; done
app_running && fail "Paseo Sos did not quit; nothing changed"

rm -rf "$APP" && ditto "$BUILD" "$APP" || {
  rm -rf "$APP"; ditto "$BACKUP" "$APP"; open "$APP"
  fail "copy failed; the previous app is back"
}
open "$APP"
for _ in $(seq 90); do
  [ "$(daemon_version)" = "$NEW" ] && { say "RESULT ok: app and daemon are $NEW"; exit 0; }
  sleep 2
done
fail "the app is installed but its daemon is $(daemon_version || true), not $NEW; previous app: $BACKUP"
