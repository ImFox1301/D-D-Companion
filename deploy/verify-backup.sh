#!/usr/bin/env bash
# Restore a custom-format pg_dump into a throwaway, network-isolated database.
set -euo pipefail
dump=${1:?Usage: verify-backup.sh path/to/file.dump}
test -s "$dump"
docker run --rm -i --network none --user postgres \
  --tmpfs /tmp:rw,mode=1777 --entrypoint sh \
  "${VERIFY_IMAGE:-postgres:17-alpine}" -ec '
  export PGHOST=/tmp PGUSER=postgres PGDATABASE=postgres
  initdb -D /tmp/check -A trust --no-locale -E UTF8 >/dev/null
  pg_ctl -D /tmp/check -o "-k /tmp -h 127.0.0.1" -w start >/dev/null
  pg_restore --exit-on-error --no-owner --no-acl --single-transaction -d postgres
  psql -X -v ON_ERROR_STOP=1 -c "
    SELECT (SELECT count(*) FROM accounts) AS accounts,
           (SELECT count(*) FROM characters) AS characters,
           (SELECT count(*) FROM rooms) AS rooms,
           (SELECT count(bag) FROM vitality) AS inventories,
           (SELECT coalesce(sum(item.value::bigint),0)
              FROM vitality CROSS JOIN LATERAL
              jsonb_each_text(bag->'"'"'items'"'"') AS item) AS items,
           (SELECT count(*) FROM room_events) AS journal,
           (SELECT count(*) FROM challenges) AS challenges,
           (SELECT count(*) FROM battles) AS battles"
  pg_ctl -D /tmp/check -m fast -w stop >/dev/null
' < "$dump"
