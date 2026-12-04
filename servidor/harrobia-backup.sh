#!/usr/bin/env bash
# Harrob-IA · copia de seguridad nocturna
# Ruta en el servidor: /usr/local/sbin/harrobia-backup.sh (permisos 750, propietario root)
# Copia lo que no se puede volver a descargar. Los modelos se recuperan con «ollama pull».
# Copia externa opcional: define NAS_DEST (p. ej. backup@nas.CENTRO.eus:/volume1/harrobia)
# en /etc/default/harrobia-backup y configura una clave SSH de root hacia el NAS.
set -euo pipefail

DEST=/srv/backups/harrobia
RETENCION_DIAS=14
STAMP=$(date +%F_%H%M)
[ -r /etc/default/harrobia-backup ] && . /etc/default/harrobia-backup

mkdir -p "$DEST" && chmod 700 "$DEST"
cd /opt/harrobia

# Parada breve para que la base de datos quede coherente; se arranca pase lo que pase
docker compose stop open-webui
trap 'docker compose start open-webui' EXIT

tar -czf "$DEST/harrobia_$STAMP.tar.gz" \
  /opt/harrobia/compose.yaml /opt/harrobia/.env /opt/harrobia/data \
  /etc/caddy/Caddyfile /var/lib/caddy/.local/share/caddy \
  /etc/systemd/system/ollama.service.d

docker compose start open-webui
trap - EXIT

# Comprobación: el archivo se puede leer entero
tar -tzf "$DEST/harrobia_$STAMP.tar.gz" >/dev/null

find "$DEST" -name 'harrobia_*.tar.gz' -mtime +"$RETENCION_DIAS" -delete

if [ -n "${NAS_DEST:-}" ]; then
  rsync -a --delete -e ssh "$DEST/" "$NAS_DEST/"
fi

echo "$(date -Is) copia correcta: harrobia_$STAMP.tar.gz ($(du -h "$DEST/harrobia_$STAMP.tar.gz" | cut -f1))"
