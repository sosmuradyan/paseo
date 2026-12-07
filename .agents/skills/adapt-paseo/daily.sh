#!/bin/zsh
# Daily adapt-paseo run (launchd: com.sos.adapt-paseo, see SKILL.md "Daily run").
# Runs on the Mac: it builds and installs "Paseo Sos.app", so it cannot run on the VPS.
set -uo pipefail
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"
cd "$HOME/Documents/Code/personal/paseo" || exit 1
echo "=== $(date)"
report=$(claude -p --model claude-opus-5-5 --effort medium --permission-mode bypassPermissions \
  "Scheduled run of the adapt-paseo skill. Read .agents/skills/adapt-paseo/SKILL.md and follow it end to end. Nobody answers questions during this run. Your last message is the report, at most 15 plain lines." 2>&1)
code=$?
echo "$report"
echo "=== exit $code"
first=$(print -r -- "$report" | grep -m1 -v '^[[:space:]]*$' | cut -c1-180 | tr -d '"\\')
osascript -e "display notification \"${first:-no report}\" with title \"Adapt Paseo\"" >/dev/null 2>&1
exit $code
