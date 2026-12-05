#!/bin/sh
# Refresh the vendored sdk/js modules in app/vendor from the sibling
# cultureblocs-string checkout. Lexicons come from scripts/sync_lexicons.py.
# Loom must work with no String running, so the validator, strip, refs
# helpers and lexicons are copied in rather than loaded from the String.
# app/test/vendor.test.mjs fails if these copies drift from the String's.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
string=${STRING_REPO:-"$here/../cultureblocs-string"}
[ -d "$string/sdk/js" ] || { echo "no cultureblocs-string at $string (set STRING_REPO)" >&2; exit 1; }

vendor="$here/app/vendor"
cp "$string/sdk/js/lexicon.js" "$string/sdk/js/strip.js" "$string/sdk/js/refs.js" "$vendor/"
echo "vendored $(ls "$vendor"/*.js | wc -l | tr -d ' ') modules from $string"
# Lexicons are no longer copied from a sibling checkout: they are pinned in
# lexicons.lock and synced, hash-verified, by scripts/sync_lexicons.py.
echo "lexicons: run python3 scripts/sync_lexicons.py (pinned in lexicons.lock)"
