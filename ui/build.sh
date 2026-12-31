#!/bin/sh
# Puts the interface where the server reads it. Usage: build.sh <folder>, normally internal/web/dist
set -eu
to=$1; here=$(cd "$(dirname "$0")" && pwd)
rm -rf "$to"; mkdir -p "$to/drive" "$to/public" "$to/img/icons"
v=$(cat "$here"/*.js "$here"/style.css "$here"/shell.html | md5sum | cut -c1-8)
for f in app.js settings.js sign.js style.css icon.svg blank.docx blank.xlsx blank.pptx muli.woff2 muli-ext.woff2 muli-LICENSE.txt; do cp "$here/$f" "$to/drive/"; done
sed "s/@V@/$v/g" "$here/sw.js" >"$to/drive/sw.js"
cp "$here/icon.svg" "$to/img/icons/favicon.svg"; cp "$here/icon.png" "$to/img/icons/favicon.png"
cp "$here/config.generated.yaml" "$to/"
sed -e "/@BOOT@/{r $here/boot.js
d}" -e "/@SHELL@/{r $here/shell.html
d}" "$here/index.html" | sed "s/@V@/$v/g" >"$to/public/index.html"
