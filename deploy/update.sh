#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd /opt/mydungeon
exec 9>.git/deploy.lock
flock -n 9 || exit 0
git diff --quiet && git diff --cached --quiet || exit 1
git fetch --tags origin main:refs/remotes/origin/main
tag=$(git tag --merged origin/main --sort=-v:refname | awk '/^v[0-9]+\.[0-9]+\.[0-9]+$/ && !seen++')
[[ -n "$tag" ]] || exit 0
target=$(git rev-parse "$tag^{commit}")
previous=$(git rev-parse HEAD)
[[ "$target" != "$previous" ]] || exit 0
git merge-base --is-ancestor "$previous" "$target"
compose() {
  local files=(-f compose.prod.yaml)
  if grep -qx 'EXTERNAL_PROXY=1' .env; then
    files+=(-f compose.proxy.yaml)
  fi
  docker compose "${files[@]}" "$@"
}
rollback() {
  trap - ERR
  (umask 022; git switch --detach "$previous")
  export APP_VERSION="$previous"
  compose up -d --wait --no-build
  exit 1
}
export APP_VERSION="$previous"
mkdir -p backups
dump="backups/$(date -u +%Y%m%dT%H%M%SZ)-$previous.dump"
compose exec -T db pg_dump -U mydungeon -Fc mydungeon > "$dump.tmp"
test -s "$dump.tmp"
mv "$dump.tmp" "$dump"
bash deploy/verify-backup.sh "$dump"
(umask 022; git switch --detach "$target")
trap rollback ERR
export APP_VERSION="$target"
compose build app
compose up -d --wait --wait-timeout 150 --no-build
trap - ERR
