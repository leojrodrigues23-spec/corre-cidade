#!/usr/bin/env bash
# Aplica shim + migrations + seed num Postgres local e roda os testes de RLS.
# Uso: supabase/tests/run.sh   (requer Postgres 15+ com initdb/pg_ctl no PATH ou em /usr/lib/postgresql/*/bin)
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)"
export PATH="${BIN:+$BIN:}$PATH"
DATA="$(mktemp -d)"
PORT="${PGTEST_PORT:-54329}"
if [ "$(id -u)" = "0" ]; then RUN="runuser -u postgres --"; chown postgres "$DATA"; else RUN=""; fi
cleanup() { $RUN pg_ctl -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
$RUN initdb -D "$DATA" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
$RUN pg_ctl -D "$DATA" -o "-p $PORT -k /tmp" -l "$DATA/log" start >/dev/null
PSQL="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create database louvor" >/dev/null
P="$PSQL -d louvor"
$P -f "$DIR/tests/_supabase_shim.sql"
$P -c "create extension pgcrypto with schema extensions"
for f in "$DIR"/migrations/*.sql; do echo "• $(basename "$f")"; sed 's/^create extension if not exists pgcrypto.*$//' "$f" | $P; done
echo "• seed.sql"; $P -f "$DIR/seed.sql" >/dev/null
echo "• testes de RLS"; $P -f "$DIR/tests/rls_test.sql" 2>&1 | sed 's/^psql:.*NOTICE:  /  /'
