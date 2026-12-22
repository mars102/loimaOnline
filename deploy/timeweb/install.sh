#!/usr/bin/env bash
set -eu
set -o pipefail
site=$1
conf=$2
docker network inspect "$3" >/dev/null
docker exec "$4" nginx -t
if test -e "$conf"; then grep -qx "# Managed by loima-online" "$conf"; fi
current=$(docker compose ls -a --format json | python3 -c "import json,sys; print(next((r[\"ConfigFiles\"] for r in json.load(sys.stdin) if r[\"Name\"]==\"loima-online\"),\"\"))")
if test -n "$current" && test "$current" != "$site/compose.yaml"; then
  echo "Уже есть другой проект loima-online в $current"; exit 1
fi
stage=$(mktemp -d "$(dirname "$site")/loima-release.XXXXXXXX")
tar -xzf - -C "$stage"
test -s "$stage/dist/index.html"
docker compose -f "$stage/compose.yaml" config -q
if test -d "$site" && test -n "$(ls -A "$site")"; then
  grep -q "Managed by loima-online" "$site/loima.http"
  test -s "$site/dist/index.html"
  cp "$site/dist/index.html" "$stage/previous.html"
fi
mkdir -p "$site/dist"
cd "$site"
cp "$stage"/{api.mjs,encounter.mjs,index.ts,game.conf,compose.yaml,loima.http,loima.https,setup.sh} .
cp -R "$stage/dist/assets" "$stage/dist/licenses" dist/
cp "$stage/dist/index.html" dist/index.next
mv dist/index.next dist/index.html
if ! bash setup.sh http; then
  if test -f "$stage/previous.html"; then cp "$stage/previous.html" dist/index.html; fi
  exit 1
fi
echo "Версия сохранена в $stage"
