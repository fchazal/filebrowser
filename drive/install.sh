#!/bin/sh
# Adds the "Files" interface to a built FileBrowser Quantum. Usage: install.sh <internal/web/dist>
# The original interface stays: it serves share links, settings and tools, and any page opened with ?classic.
set -eu
dist=$1; here=$(dirname "$0"); page=$dist/public/index.html
grep -q 'id="t-files"' "$page" && { echo "already installed"; exit 0; }
mkdir -p "$dist/drive"; cp "$here"/ui/* "$dist/drive/"
v=$(cat "$here"/ui/app.js "$here"/ui/style.css | md5sum | cut -c1-8)
awk -v v="$v" -v shell="$here/ui/shell.html" '
  # The tags that start the original interface are kept aside, and used only when it is asked for.
  /<link rel="(preload|modulepreload)"|<link rel="stylesheet"|<script type="module"/ { kept = kept $0 "\n"; if (/type="module"/) found = 1; next }
  /<\/head>/ {
    printf "  <template id=\"t-classic\">\n%s  </template>\n", kept
    print "  <template id=\"t-files\">"
    print "  <link rel=\"stylesheet\" href=\"{{ .htmlVars.staticURL }}/drive/style.css?v=" v "\">"
    print "  <script type=\"module\" src=\"{{ .htmlVars.staticURL }}/drive/app.js?v=" v "\"></script>"
    print "  </template>"
    print "  <template id=\"t-shell\">"; while ((getline line < shell) > 0) print line; print "  </template>"
    print "  <script nonce=\"{{ .cspNonce }}\">"; while ((getline line < boot) > 0) print line; print "  </script>"
  }
  { print }
  END { if (!found) { print "the original page has changed: install.sh must be updated" > "/dev/stderr"; exit 1 } }
' boot="$here/ui/boot.js" "$page" >"$page.new"
mv "$page.new" "$page"
echo "Files interface installed ($v)"
