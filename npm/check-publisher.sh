#!/bin/bash
set -euo pipefail
registry="${NPM_REGISTRY:-https://registry.npmjs.org}"
id_token="$(curl -fsS --retry 3 -H "Authorization: Bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=npm:registry.npmjs.org" | jq -er .value)"
[ -z "${GITHUB_ACTIONS:-}" ] || echo "::add-mask::$id_token" >&2
answer="$(mktemp)"
trap 'rm -f "$answer"' EXIT
code="$(curl -sS --retry 3 -o "$answer" -w '%{http_code}' -X POST -H "Authorization: Bearer $id_token" "$registry/-/npm/v1/oidc/token/exchange/package/@xenoci%2fbox")"
case "$code" in
  2??) echo "npm accepts $GITHUB_WORKFLOW_REF as a trusted publisher of @xenoci/box"; exit 0 ;;
  400|401|403|404) ;;
  *) echo "npm answered HTTP $code to the token exchange; nothing built or published"; exit 1 ;;
esac
workflow="${GITHUB_WORKFLOW_REF%@*}"
cat <<TEXT
npm refused this workflow: HTTP $code, $(jq -r '.message // "no message"' "$answer" 2>/dev/null || echo "no message"). Nothing was built, tagged or published.

@xenoci/box has no trusted publisher that matches this run. The package owner adds one at https://www.npmjs.com/package/@xenoci/box/access, Trusted publishing, GitHub Actions:

- Organization or user: ${GITHUB_REPOSITORY%/*}
- Repository: ${GITHUB_REPOSITORY#*/}
- Workflow filename: ${workflow##*/}
- Environment name: empty
- Allowed actions: npm publish and npm dist-tag

npm drops a new entry that has no successful publish within 2 days. Close the open "Automatic release" issue after adding it: the next scheduled run then publishes to next.
TEXT
exit 3
