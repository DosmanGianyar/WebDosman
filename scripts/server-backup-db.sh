#!/usr/bin/env bash
# Backup database Website DOSMAN sebelum `prisma db push`.
# Dipakai sekali saat deploy; aman dihapus setelahnya.
set -euo pipefail
cd /home/dosman/apps/website-dosman

# Ambil DATABASE_URL tanpa meng-source .env (hindari ekspansi karakter khusus)
DBURL=$(grep -m1 '^DATABASE_URL=' .env | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")

rest="${DBURL#*://}"
creds="${rest%%@*}"
hostpart="${rest#*@}"

DBUSER="${creds%%:*}"
DBPASS="${creds#*:}"
DBHOSTPORT="${hostpart%%/*}"
DBHOST="${DBHOSTPORT%%:*}"
DBPATH="${hostpart#*/}"
DBNAME="${DBPATH%%\?*}"

echo "host=${DBHOST} db=${DBNAME} user=${DBUSER}"

TS=$(date +%Y%m%d_%H%M%S)
OUT="/home/dosman/backup_website_dosman_${TS}.sql.gz"

MYSQL_PWD="$DBPASS" mysqldump \
  --host="$DBHOST" --user="$DBUSER" \
  --single-transaction --quick --no-tablespaces \
  "$DBNAME" 2>/dev/null | gzip > "$OUT"

BYTES=$(stat -c%s "$OUT")
if [ "$BYTES" -lt 20000 ]; then
  echo "PERINGATAN: ukuran dump hanya ${BYTES} bytes, periksa manual."
else
  echo "OK: backup tersimpan ${BYTES} bytes"
fi

ls -lh "$OUT"
