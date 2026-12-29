#!/bin/bash
# usage: oga_dl.sh <dest-root> <slug> <category>
DEST_ROOT="$1"; SLUG="$2"; CAT="$3"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"
PAGE=$(curl -sL -m 45 -A "$UA" "https://opengameart.org/content/$SLUG")
[ -z "$PAGE" ] && { echo "[FAIL/page] $SLUG"; exit 1; }
TITLE=$(printf '%s' "$PAGE" | grep -oE '<title>[^<]*' | head -1 | sed 's/<title>//;s/ | OpenGameArt.*//')
# Lấy tác giả từ thẻ meta dcterms.creator — KHÔNG quét link /users/ nữa:
# cách cũ vơ cả tên người BÌNH LUẬN vào trường tác giả. Với asset CC-BY thì
# ghi công sai người là vi phạm license, không phải lỗi thẩm mỹ.
AUTHOR=$(printf '%s' "$PAGE" | python3 -c "
import sys,re,html
h=sys.stdin.read()
m=re.search(r'name=\"dcterms.creator\"[^>]*content=\"([^\"]*)\"', h)
print(html.unescape(m.group(1)).strip() if m else '')
")
LIC=$(printf '%s' "$PAGE" | grep -oE 'license_images/[a-z0-9_.-]+\.png' | sed 's#license_images/##;s#\.png##;s#_[0-9]*$##' | sort -u | tr '\n' ',' )
# Có trang không gắn badge ảnh mà chỉ ghi chữ -> đọc thêm phần "License(s):".
[ -z "$LIC" ] && LIC=$(printf '%s' "$PAGE" | python3 -c "
import sys,re,html
h=sys.stdin.read()
m=re.search(r'License\(s\):(.{0,120})', h, re.S|re.I)
t=' '.join(html.unescape(re.sub(r'<[^>]+>',' ', m.group(1))).split()) if m else ''
print(re.sub(r'\s*Collections.*$','',t).strip())
")
# Yêu cầu ghi công riêng của tác giả, nếu trang có nêu.
ATTR=$(printf '%s' "$PAGE" | python3 -c "
import sys,re,html
h=sys.stdin.read()
m=re.search(r'Attribution Instructions:(.{0,300})', h, re.S|re.I)
t=' '.join(html.unescape(re.sub(r'<[^>]+>',' ', m.group(1))).split()) if m else ''
print(re.sub(r'\s*File\(s\).*$','',t).strip())
")
FILES=$(printf '%s' "$PAGE" | grep -oE 'https?://opengameart\.org/sites/default/files/[^"<>]+\.(zip|rar|7z|tar\.gz|png|gif|jpg|jpeg|ogg|wav|mp3|ttf|aseprite)' \
  | grep -v 'license_images\|/styles/\|comment_type_images\|/pictures/' | sort -u)
[ -z "$FILES" ] && { echo "[FAIL/nofiles] $SLUG"; exit 1; }
OUT="$DEST_ROOT/$CAT/$SLUG"
mkdir -p "$OUT"
printf 'source: https://opengameart.org/content/%s\ntitle: %s\nauthor: %s\nlicense_badges: %s\nattribution: %s\n' "$SLUG" "$TITLE" "${AUTHOR:-see page}" "$LIC" "${ATTR:-none}" > "$OUT/SOURCE.txt"
n=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  fn=$(basename "${f%%\?*}" | python3 -c "import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))")
  curl -sL -m 240 -A "$UA" -o "$OUT/$fn" "$f" && n=$((n+1))
done <<< "$FILES"
echo "[OK] $SLUG -> $n file(s) | lic=$LIC | by=${AUTHOR:-?}"
