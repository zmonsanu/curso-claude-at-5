#!/usr/bin/env bash
# Hook PreToolUse: impide que Claude lea los ficheros de secretos .env y .env.development.
# Recibe por stdin el JSON de la llamada a la herramienta (Read, Grep, Glob, Bash...).
# Si la llamada menciona alguno de esos ficheros, sale con código 2: la llamada se
# bloquea y el mensaje de stderr se devuelve a Claude.
# .env.example y otras variantes (.env.production, etc.) NO se bloquean.

set -u

# Ficheros protegidos (nombres exactos, sin ruta). Añade aquí más si hace falta.
ficheros_protegidos=('.env' '.env.development')

entrada=$(cat)

# El nombre debe ir precedido de inicio, "/", "\", comillas, espacio o similar,
# y seguido de un carácter que no continúe el nombre (así .env.example no coincide).
for fichero in "${ficheros_protegidos[@]}"; do
  patron=$(printf '%s' "$fichero" | sed 's/\./\\./g')
  if printf '%s' "$entrada" | grep -Eq "(^|[^A-Za-z0-9_.-])${patron}([^A-Za-z0-9_.-]|$)"; then
    echo "Bloqueado: no está permitido leer '$fichero' (contiene secretos)." >&2
    echo "Si necesitas saber qué variables existen, consulta .env.example." >&2
    exit 2
  fi
done

exit 0
