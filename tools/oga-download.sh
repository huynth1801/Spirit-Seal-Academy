#!/bin/bash
# usage: oga_dl.sh <dest-root> <slug> <category>
DEST_ROOT="$1"; SLUG="$2"; CAT="$3"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"
PAGE=$(curl -sL -m 45 -A "$UA" "https://opengameart.org/content/$SLUG")
[ -z "$PAGE" ] && { echo "[FAIL/page] $SLUG"; exit 1; }
TITLE=$(printf '%s' "$PAGE" | grep -oE '<title>[^<]*' | head -1 | sed 's/<title>//;s/ | OpenGameArt.*//')
AUTHOR=$(printf '%s' "$PAGE" | python3 -c "
import sys,re
h=sys.stdin.read()
m=re.search(r'Author\(s\)?.*?</div>', h, re.S|re.I)
seg=m.group(0) if m else h
u=re.findall(r'/users/([A-Za-z0-9._%-]+)', seg)
print(', '.join(dict.fromkeys(u)) if u else '')
")
LIC=$(printf '%s' "$PAGE" | grep -oE 'license_images/[a-z0-9\.\-]+\.png' | sed 's#license_images/##;s#\.png##' | sort -u | tr '\n' ',' )
FILES=$(printf '%s' "$PAGE" | grep -oE 'https?://opengameart\.org/sites/default/files/[^"<>]+\.(zip|rar|7z|tar\.gz|png|ogg|wav|mp3|ttf|aseprite)' \
  | grep -v 'license_images\|/styles/\|comment_type_images\|/pictures/' | sort -u)
[ -z "$FILES" ] && { echo "[FAIL/nofiles] $SLUG"; exit 1; }
OUT="$DEST_ROOT/$CAT/$SLUG"
mkdir -p "$OUT"
printf 'source: https://opengameart.org/content/%s\ntitle: %s\nauthor: %s\nlicense_badges: %s\n' "$SLUG" "$TITLE" "${AUTHOR:-see page}" "$LIC" > "$OUT/SOURCE.txt"
n=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  fn=$(basename "${f%%\?*}" | python3 -c "import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))")
  curl -sL -m 240 -A "$UA" -o "$OUT/$fn" "$f" && n=$((n+1))
done <<< "$FILES"
echo "[OK] $SLUG -> $n file(s) | lic=$LIC | by=${AUTHOR:-?}"
