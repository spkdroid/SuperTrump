#!/bin/bash
#
# Super Trump installer: deploys this project to the server without losing data.
#
#   ./deploy.sh             Build this folder's code on the server and deploy it
#   ./deploy.sh --restart   Stop and start the version that is already live
#   ./deploy.sh --dry-run   Back up, upload and build, but leave the live app alone
#   ./deploy.sh --yes       Skip the confirmation question
#
# The database container and its volume are never stopped, rebuilt or removed.
# If the new version fails its checks, the previous one is put back.

set -uo pipefail

SERVER="${SUPERTRUMP_SERVER:-root@159.223.175.140}"
LOCAL_BACKUPS="$HOME/SuperTrump-backups"
MODE=deploy; DRY=0; YES=0
for arg in "$@"; do
  case "$arg" in
    --restart) MODE=restart ;;
    --dry-run) DRY=1 ;;
    --yes|-y)  YES=1 ;;
    -h|--help) sed -n '3,11p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)"; exit 2 ;;
  esac
done
if [ $MODE = restart ] && [ $DRY = 1 ]; then echo "Use --restart or --dry-run, not both."; exit 2; fi

cd "$(dirname "$0")" || exit 1
ID=$(date +%Y%m%d-%H%M%S)
WORK=$(mktemp -d /tmp/stdeploy.XXXXXX) || exit 1
LOG="${TMPDIR:-/tmp}/supertrump-deploy-$ID.log"; : > "$LOG"
REMOTE="/root/supertrump-deploy-$ID"
SWAPPING=0; CONNECTED=0

# ---------- display ----------
if [ -t 1 ]; then B=$'\033[1m'; G=$'\033[32m'; R=$'\033[31m'; Y=$'\033[33m'; C=$'\033[36m'; D=$'\033[2m'; N=$'\033[0m'; CL=$'\r\033[K'
else B=; G=; R=; Y=; C=; D=; N=; CL=; fi
STEP=0
if [ $MODE = restart ]; then TOTAL=9; elif [ $DRY = 1 ]; then TOTAL=7; else TOTAL=13; fi

bar() { # steps finished
  local w=24 f i out=; f=$(( $1 * w / TOTAL ))
  for ((i = 0; i < w; i++)); do if [ $i -lt $f ]; then out+='█'; else out+='░'; fi; done
  printf '%s %3d%%' "$out" $(( $1 * 100 / TOTAL ))
}
begin() { STEP=$((STEP + 1)); LABEL=$1; T0=$SECONDS; echo "== $1" >> "$LOG"; }
draw()  { [ -t 1 ] && printf '%s%s %s  %s %s(%ss)%s' "$CL" "$C$(bar $((STEP - 1)))$N" "$1" "$LABEL" "$D" $((SECONDS - T0)) "$N"; return 0; }
ok()    { printf '%s%s %s✔%s  %s%s %s(%ss)%s\n' "$CL" "$C$(bar $STEP)$N" "$G" "$N" "$LABEL" "${1:+: $1}" "$D" $((SECONDS - T0)) "$N"; }
bad()   { printf '%s%s %s✘  %s%s\n' "$CL" "$C$(bar $((STEP - 1)))$N" "$R" "$LABEL" "$N"; }
die()   { printf '\n%s%s%s\nFull log: %s\n' "$R" "$1" "$N" "$LOG"; exit 1; }

run() { # label, command...
  begin "$1"; shift
  : > "$WORK/out"
  "$@" > "$WORK/out" 2>&1 < /dev/null & local pid=$! i=0 s='|/-\'
  while kill -0 $pid 2>/dev/null; do draw "${s:$((i++ % 4)):1}"; sleep 0.2; done
  if wait $pid; then cat "$WORK/out" >> "$LOG"; ok "$(sed -n 's/^INFO //p' "$WORK/out" | tail -1)"
  else cat "$WORK/out" >> "$LOG"; bad; echo; tail -15 "$WORK/out"; die "Stopped. The live app was not changed."; fi
}

# ---------- connection ----------
SSH=(ssh -o ControlMaster=auto -o ControlPath="$WORK/c" -o ControlPersist=15m
     -o ConnectTimeout=15 -o ServerAliveInterval=15 -o StrictHostKeyChecking=accept-new)
remote() { "${SSH[@]}" "$SERVER" "$@"; }
cleanup() {
  trap - EXIT INT TERM
  if [ $CONNECTED = 1 ]; then
    [ $SWAPPING = 0 ] && remote "rm -rf '$REMOTE'; docker image rm supertrump-backend:$ID supertrump-frontend:$ID" >/dev/null 2>&1
    "${SSH[@]}" -O exit "$SERVER" >/dev/null 2>&1
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT
trap 'echo; [ $SWAPPING = 1 ] && echo "The server will finish (or roll back) on its own. Progress: $REMOTE/swap.log"; exit 130' INT TERM

# ---------- steps ----------
check_server() {
  remote 'set -e
    cd /opt/SuperTrump; test -f .env; test -f docker-compose.prod.yml
    for c in db backend frontend; do docker inspect supertrump-$c >/dev/null; done
    docker exec supertrump-db pg_isready -q -U supertrump -d supertrump
    free=$(df -Pm / | awk "NR==2{print \$4}")
    [ "$free" -ge 2048 ] || { echo "Only ${free} MB of disk is free; 2048 MB is needed."; exit 1; }
    echo "INFO healthy, $((free / 1024)) GB free"'
}
backup() {
  remote "set -e; umask 077; mkdir -p /root/backups; cd /root/backups; f=before-deploy-$ID.dump
    docker exec supertrump-db pg_dump -U supertrump -d supertrump -Fc > \$f
    docker exec -i supertrump-db pg_restore -l < \$f | grep -q 'TABLE DATA'
    echo \"INFO \$f\"" || return 1
}
copy_backup() {
  local f="$LOCAL_BACKUPS/before-deploy-$ID.dump" a b
  mkdir -p "$LOCAL_BACKUPS" && chmod 700 "$LOCAL_BACKUPS" || return 1
  (umask 077; remote "cat /root/backups/before-deploy-$ID.dump" > "$f") || return 1
  a=$(shasum -a 256 < "$f" | cut -d' ' -f1)
  b=$(remote "sha256sum < /root/backups/before-deploy-$ID.dump" | cut -d' ' -f1)
  [ -n "$a" ] && [ "$a" = "$b" ] || { echo "The copy does not match the original."; return 1; }
  echo "INFO checksum matches"
}
run_tests() {
  command -v node >/dev/null || { echo "INFO skipped, Node is not installed here"; return 0; }
  node --test tests/*.mjs && echo "INFO passed"
}
upload() {
  # Tracked and new files only: never node_modules, .env or other ignored files
  git ls-files -z -co --exclude-standard -- backend frontend |
    while IFS= read -r -d '' f; do [ -f "$f" ] && printf '%s\0' "$f"; done > "$WORK/files"
  [ -s "$WORK/files" ] || { echo "No project files found."; return 1; }
  COPYFILE_DISABLE=1 tar czf "$WORK/src.tgz" --null -T "$WORK/files" || return 1
  remote "mkdir -p '$REMOTE' && cat > '$REMOTE/src.tgz' && tar xzf '$REMOTE/src.tgz' -C '$REMOTE'" < "$WORK/src.tgz" || return 1
  echo "INFO $(du -h "$WORK/src.tgz" | awk '{print $1}')"
}
build() { remote "docker build --progress=plain -t supertrump-$1:$ID '$REMOTE/$1'"; }

# Runs on the server, detached, so a dropped connection cannot leave the app down.
write_swap() {
cat > "$WORK/swap.sh" <<'REMOTE_SCRIPT'
#!/bin/bash
# usage: swap.sh <deploy|restart> <id>
set -uo pipefail
MODE=$1; ID=$2
APP=${APP:-/opt/SuperTrump}; BACKUPS=${BACKUPS:-/root/backups}; LOCK=${LOCK:-/run/supertrump-deploy.lock}
STOPPED=0
say() { echo "@@ $*"; }
compose() { docker compose -f "$APP/docker-compose.prod.yml" --project-directory "$APP" "$@"; }
start() { compose up -d --no-build --no-deps --force-recreate "$1"; }
counts() {
  docker exec supertrump-db psql -U supertrump -d supertrump -v ON_ERROR_STOP=1 -Atc "select table_name||' '||(xpath('/row/c/text()',query_to_xml(format('select count(*) c from %I.%I',table_schema,table_name),false,true,'')))[1]::text from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1"
}
wait_for() { local i; for i in $(seq 45); do "$@" >/dev/null 2>&1 && return 0; sleep 1; done; return 1; }
api_up()  { docker exec supertrump-backend wget -qO- http://127.0.0.1:3000/api/games; }
site_up() { curl -fsS -m 5 http://127.0.0.1/api/games && curl -fsS -m 5 http://127.0.0.1/ | grep 'id="app"'; }
fail() {
  say "FAIL $1"
  if [ $STOPPED = 1 ]; then
    docker logs --tail 30 supertrump-backend
    for s in backend frontend; do docker tag supertrump-$s:rollback supertrump-$s:latest; done
    start backend; start frontend
    if wait_for site_up; then say "END rolledback"; else say "END down"; fi
  else say "END unchanged"; fi
  exit 1
}
exec 9> "$LOCK"; flock -n 9 || fail "Another deployment is already running"

for s in backend frontend; do
  docker tag "$(docker inspect -f '{{.Image}}' supertrump-$s)" supertrump-$s:rollback || fail "Could not save the current version"
done

say "BEGIN Stopping the app (database stays on)"
STOPPED=1
docker stop supertrump-frontend supertrump-backend || fail "Could not stop the app"
say "OK"

say "BEGIN Taking a final database backup"
umask 077
F="$BACKUPS/final-$ID.dump"
docker exec supertrump-db pg_dump -U supertrump -d supertrump -Fc > "$F" &&
  docker exec -i supertrump-db pg_restore -l < "$F" | grep 'TABLE DATA' || fail "The backup failed"
BEFORE=$(counts) && [ -n "$BEFORE" ] || fail "Could not count the saved records"
say "OK $(basename "$F")"

say "BEGIN Starting the backend"
if [ "$MODE" = deploy ]; then
  for s in backend frontend; do docker tag supertrump-$s:$ID supertrump-$s:latest || fail "The new version is missing"; done
else
  for s in backend frontend; do docker tag supertrump-$s:rollback supertrump-$s:latest || fail "The current version is missing"; done
fi
start backend && wait_for api_up || fail "The backend did not start"
say "OK"

# The site is still closed here, so nobody can have changed any records.
say "BEGIN Checking that no data was lost"
AFTER=$(counts) || fail "Could not count the saved records"
while read -r table n; do
  now=$(awk -v t="$table" '$1 == t {print $2}' <<< "$AFTER")
  [ -n "$now" ] && [ "$now" -ge "$n" ] || fail "Table $table had $n records and now has ${now:-none}. Backup: $F"
done <<< "$BEFORE"
say "OK $(awk '{t += $2} END {print t " records in " NR " tables"}' <<< "$AFTER")"

say "BEGIN Starting the website"
start frontend && wait_for site_up || fail "The website did not respond"
say "OK"

say "BEGIN Cleaning up"
docker image rm supertrump-backend:$ID supertrump-frontend:$ID
docker image prune -f
docker builder prune -f --filter until=168h
for kind in before-deploy final; do ls -1t "$BACKUPS"/$kind-*.dump 2>/dev/null | tail -n +11 | xargs -r rm -f --; done
say "OK"
say "END success"
REMOTE_SCRIPT
}

follow_swap() {
  local seen=0 lost=0 i=0 s='|/-\' line kind rest n
  while :; do
    if n=$(remote "pgrep -f 'bash $REMOTE/[s]wap.sh' >/dev/null; alive=\$?; grep '^@@ ' '$REMOTE/swap.log'; [ \$alive = 0 ] || echo '@@ GONE'" 2>>"$LOG"); then
      lost=0; printf '%s\n' "$n" > "$WORK/marks"
      while IFS= read -r line; do
        read -r _ kind rest <<< "$line"
        case "$kind" in
          BEGIN) begin "$rest" ;;
          OK)    ok "$rest" ;;
          FAIL)  bad; printf '   %s%s%s\n' "$R" "$rest" "$N"; LABEL="Restoring the previous version" ;;
          END)   RESULT=$rest; return ;;
          GONE)  RESULT=unknown; return ;;
        esac
        [ "$kind" = GONE ] || seen=$((seen + 1))
      done < <(tail -n +$((seen + 1)) "$WORK/marks")
    else
      lost=$((lost + 1)); [ $lost -ge 10 ] && { RESULT=unknown; return; }
    fi
    draw "${s:$((i++ % 4)):1}"; sleep 0.5
  done
}

# ---------- start ----------
printf '\n%s♠ ♥  Super Trump installer  ♦ ♣%s\n\n' "$B" "$N"
echo "  Server:  $SERVER"
if [ $MODE = restart ]; then echo "  Action:  restart the version that is already live"
else
  git rev-parse --git-dir >/dev/null 2>&1 || die "Run this from the SuperTrump git project."
  echo "  Action:  $([ $DRY = 1 ] && echo 'test build only, nothing goes live' || echo "deploy this folder's code")"
  echo "  Version: $(git log -1 --format='%h %s')"
  changed=$(git status --porcelain -- backend frontend | wc -l | tr -d ' ')
  [ "$changed" = 0 ] || echo "  ${Y}Includes $changed uncommitted file(s) in backend/ and frontend/${N}"
fi
if [ $DRY = 0 ]; then
  echo "  Players will be offline for a short time while the app is swapped."
  if [ $YES = 0 ]; then
    printf '\nContinue? [y/N] '; read -r answer || answer=
    case "$answer" in y|Y|yes|YES) ;; *) echo "Cancelled. Nothing was changed."; exit 0 ;; esac
  fi
fi

printf '\nConnecting (type your SSH password or key passphrase if asked)...\n'
if ! remote true; then
  echo; echo "This server accepts SSH keys only. Check that your key is in ~/.ssh/id_ed25519."
  die "Could not log in to $SERVER."
fi
CONNECTED=1
printf '%sConnected.%s\n\n' "$G" "$N"

run "Checking the server" check_server
if [ $MODE = deploy ]; then run "Running tests" run_tests; fi
run "Backing up the database" backup
run "Copying the backup to this computer" copy_backup
if [ $MODE = deploy ]; then
  run "Uploading the code" upload
  run "Building the backend" build backend
  run "Building the website" build frontend
fi
if [ $DRY = 1 ]; then printf '\n%s%sTest build passed.%s The live app was not changed.\n\n' "$B" "$G" "$N"; exit 0; fi

write_swap
remote "mkdir -p '$REMOTE' && cat > '$REMOTE/swap.sh'" < "$WORK/swap.sh" || die "Upload failed. The live app was not changed."
SWAPPING=1; RESULT=unknown
remote "cd / && : > '$REMOTE/swap.log' && { setsid nohup bash '$REMOTE/swap.sh' $MODE $ID >> '$REMOTE/swap.log' 2>&1 < /dev/null & }" || true
begin "Preparing"; STEP=$((STEP - 1))
follow_swap
remote "cat '$REMOTE/swap.log'" >> "$LOG" 2>/dev/null
[ "$RESULT" = unknown ] || SWAPPING=0

case "$RESULT" in
  success)
    printf '\n%s%s✔ Super Trump is live.%s  http://%s\n' "$B" "$G" "$N" "${SERVER#*@}"
    printf '  Backup on this computer: %s\n  Log: %s\n\n' "$LOCAL_BACKUPS/before-deploy-$ID.dump" "$LOG" ;;
  rolledback) die "The update failed, so the previous version was put back and is running." ;;
  unchanged)  die "Stopped. The live app was not changed." ;;
  down)       die "The update failed and the previous version did not come back up. The database is untouched. Server backup: /root/backups/final-$ID.dump" ;;
  *)          die "Lost track of the server. Check: ssh $SERVER cat $REMOTE/swap.log" ;;
esac
