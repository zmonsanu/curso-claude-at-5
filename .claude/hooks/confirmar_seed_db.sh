#!/usr/bin/env bash
# Hook PreToolUse (Bash|PowerShell): detecta si se va a lanzar el script de seed de la BBDD
# (scripts/init_db.js, directamente con node o con "npm run db:init") y pide confirmación
# al usuario antes de ejecutarlo, porque borra todos los datos (vendehumos y usuarios).
# Recibe por stdin el JSON de la llamada a la herramienta.
# Devuelve permissionDecision "ask": Claude Code muestra el aviso y el usuario decide.

set -u

entrada=$(cat)

# node ... init_db(.js)  |  npm/pnpm/yarn ... db:init
if printf '%s' "$entrada" | grep -Eq '(node[^|;&"]*init_db|(npm|pnpm|yarn)[^|;&"]*db:init)'; then
  cat <<'JSON'
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "ask",
    "permissionDecisionReason": "Vas a lanzar el script de seed (init_db.js): BORRA la base de datos completa (vendehumos y usuarios registrados) y la recrea con los 20 datos de ejemplo. ¿Continuar?"
  }
}
JSON
fi

exit 0
