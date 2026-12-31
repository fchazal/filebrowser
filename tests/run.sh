#!/bin/sh
# Starts a new server for each part of the checks and runs them together.  sh tests/run.sh [image]
# DIST=folder uses an interface built by ui/build.sh instead of the one of the image.
# The server runs as the person who starts the checks, so that both can write in the same folders.
image=${1:-files}; here=$(cd "$(dirname "$0")" && pwd); top=$(mktemp -d); n=0; list=${PARTS:-look files share admin}
[ "$(id -u)" = 0 ] || as="--user $(id -u):$(id -g) --tmpfs /home/filebrowser/data:mode=1777 --tmpfs /home/filebrowser/tmp:mode=1777 -v $here/../config.yaml:/home/filebrowser/config.yaml:ro -e FILEBROWSER_CONFIG=/home/filebrowser/config.yaml"
for part in $list; do n=$((n + 1)); (
  port=$((18080 + n)); name=files-check-$n; mkdir -p "$top/$part"; chmod 777 "$top/$part"
  docker rm -f $name >/dev/null 2>&1; docker run -d --name $name $as -p 127.0.0.1:$port:8080 -v "$top/$part:/srv" ${DIST:+-v "$DIST:/home/filebrowser/internal/web/dist:ro"} -e FILEBROWSER_ADMIN_PASSWORD=adminadmin "$image" >/dev/null
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do curl -fs --noproxy 127.0.0.1 -o /dev/null http://127.0.0.1:$port/health && break; sleep 1; done
  NO_PROXY=localhost,127.0.0.1 node "$here/ui.mjs" http://localhost:$port "$top/$part" $part >"$top/$part.log" 2>&1; echo $? >"$top/$part.code"; [ "$(cat "$top/$part.code")" = 0 ] || docker logs --tail 20 $name >>"$top/$part.log" 2>&1; docker rm -f $name >/dev/null ) & done; wait
code=0; for part in $list; do echo "== $part"; cat "$top/$part.log"; [ "$(cat "$top/$part.code")" = 0 ] || code=1; done; exit $code
