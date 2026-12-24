#!/bin/sh
set -u
shell="$1"
failed=0
bad() { echo "FAIL $1"; failed=1; }

line="$GUIDED_LINE"
case "$line" in *login*) ;; *) line="$line && ~/.local/bin/xenobox login" ;; esac
case "$line" in *login) line="$line --timeout 5" ;; esac
echo "\$ $line"
out=$("$shell" -c "$line" 2>&1 </dev/null); code=$?
printf '%s\n' "$out" | sed -E 's/[A-Z0-9]{4}-[A-Z0-9]{4}/<code>/g; s/(client_id|code_challenge|state)=[^&]*/\1=<hidden>/g'
case "$code" in 0|4) ;; *) bad "the guided line ended with $code" ;; esac
printf '%s\n' "$out" | grep -qE 'https://xenobox\.dev/(login\?code=|api/v1/oauth/authorize\?)' || bad "no sign-in address was printed"
"$HOME/.local/bin/box" --version || bad "the older name box does not run"

while IFS= read -r command; do
  [ -n "$command" ] || continue
  "$HOME/.local/bin/xenobox" $command --help >/dev/null 2>&1 </dev/null || bad "the docs name 'xenobox $command' and the installed CLI does not have it"
done <<END_OF_COMMANDS
$DOCS_COMMANDS
END_OF_COMMANDS
exit "$failed"
