#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ ! -f .env.deploy ]]; then
  echo "Создайте .env.deploy по образцу .env.deploy.example" >&2
  exit 1
fi
# Read literal values only. Never evaluate shell commands from the configuration.
setting() {
  local value
  value=$(sed -n "s/^$1=//p" .env.deploy)
  if [[ ! $value =~ $2 || $value == *"/../"* || $value == */.. ]]; then
    echo "Проверьте $1 в .env.deploy" >&2
    return 1
  fi
  printf '%s' "$value"
}
name='^[a-zA-Z0-9][a-zA-Z0-9_.-]*$'
path='^/[a-zA-Z0-9_][a-zA-Z0-9_./-]*$'
server=$(setting SSH_TARGET '^[a-zA-Z0-9_][a-zA-Z0-9_-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*$')
site=$(setting SITE_DIR "$path")
conf=$(setting PROXY_CONF "$path")
proxy=$(setting PROXY_CONTAINER "$name")
network=$(setting PROXY_NETWORK "$name")
tls=$(setting TLS_VOLUME "$name")
acme=$(setting ACME_VOLUME "$name")
domain=$(setting DOMAIN '^[a-zA-Z0-9][a-zA-Z0-9.-]*$')
case "${1:-}" in
  https) exec ssh -t "$server" "cd $site && bash setup.sh https" ;;
  ""|build) ;;
  *) echo 'Usage: bash deploy/timeweb/publish.sh [build|https]' >&2; exit 2 ;;
esac
npm run build
archive=$(mktemp /private/tmp/loima-release.XXXXXXXX)
rendered=$(mktemp -d)
trap 'rm -rf "$rendered"' EXIT
for file in compose.yaml setup.sh loima.http loima.https; do
  sed -e "s|__PROXY_CONF__|$conf|g" -e "s|__PROXY_CONTAINER__|$proxy|g" \
      -e "s|__PROXY_NETWORK__|$network|g" -e "s|__TLS_VOLUME__|$tls|g" \
      -e "s|__ACME_VOLUME__|$acme|g" -e "s|__DOMAIN__|$domain|g" \
      "deploy/timeweb/$file" > "$rendered/$file"
done
cp apps/profiles/api.mjs apps/profiles/encounter.mjs packages/shared/src/index.ts deploy/timeweb/game.conf "$rendered/"
COPYFILE_DISABLE=1 tar --format=ustar -czf "$archive" -C "$rendered" api.mjs encounter.mjs index.ts game.conf compose.yaml setup.sh loima.http loima.https -C "$PWD/apps/client" dist
tar -tzf "$archive" >/dev/null
echo "Сборка готова $archive"
if [[ ${1:-} == build ]]; then exit 0; fi
# SSH reads the archive from stdin, leaving the terminal available for the password.
command=$(python3 -c 'import shlex,sys; print(shlex.join(["bash","-c",open("deploy/timeweb/install.sh").read(),"install",*sys.argv[1:]]))' "$site" "$conf" "$network" "$proxy")
ssh "$server" "$command" < "$archive"
