#!/bin/sh
# Adds our functions to the source of the engine. Usage: apply.sh <backend folder>
# Two new files, and three lines that call them. Stops if the engine has changed too much.
set -eu
here=$(dirname "$0"); cd "$1"
cp "$here/state_files.go" internal/state/files.go
cp "$here/web_files.go" internal/web/files.go
add() {  # file, existing line, where (a: after, i: before), line to add
  [ "$(grep -cxF "$2" "$1")" = 1 ] || { echo "$1 has changed: engine/apply.sh must be updated" >&2; exit 1; }
  awk -v old="$2" -v where="$3" -v new="$4" '$0 == old { print where == "a" ? $0 "\n" new : new "\n" $0; next } { print }' "$1" >"$1.new"
  mv "$1.new" "$1"
}
t=$(printf '\t')
add internal/state/state.go "${t}var userCount int" i "${t}if err = InitFilesOffice(); err != nil { return existingDb, err }"
add internal/web/httpRouter.go "${t}publicApi.HandleFunc(\"GET /users\", withUser(userGetHandler))" a "${t}filesRoutes(api)"
add internal/web/users.go "${t}activity.RecordUserMutation(r, toActor(d), activitydb.EventUserDelete, &uVal, nil)" i "${t}state.DropFilesProfile(givenUserId)"
