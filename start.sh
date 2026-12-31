#!/bin/sh
# Without a database, the engine would create the account "admin" with the password "admin".
db=${FILEBROWSER_DATABASE_PATH:-data/database.sqlite}
if [ ! -s "$db" ] && [ -z "${FILEBROWSER_ADMIN_PASSWORD:-}" ]; then
  echo "No database yet: set FILEBROWSER_ADMIN_PASSWORD for the first start." >&2; exit 1
fi
exec ./filebrowser "$@"
