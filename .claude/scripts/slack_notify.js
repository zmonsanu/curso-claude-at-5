// Envía un mensaje a un canal de Slack.
// Uso: node .claude/scripts/slack_notify.js <canal> <mensaje>
// El token se toma de la variable de entorno SLACK_BOT_TOKEN. Si no está definida,
// se carga el fichero .env de la raíz del proyecto (las variables ya definidas
// en el entorno tienen prioridad sobre las del fichero).
const fs = require('node:fs')
const path = require('node:path')

function cargar_env() {
  const fichero = path.join(__dirname, '..', '..', '.env')
  if (fs.existsSync(fichero)) process.loadEnvFile(fichero)
}

async function llamar_slack(metodo, token, opciones) {
  const respuesta = await fetch('https://slack.com/api/' + metodo, {
    method: opciones.body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json; charset=utf-8'
    },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined
  })
  return respuesta.json()
}

async function buscar_canal(token, nombre) {
  let cursor = ''
  do {
    const url = 'conversations.list?limit=1000&exclude_archived=true&types=public_channel,private_channel' +
      (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')
    const r = await llamar_slack(url, token, {})
    if (!r.ok) throw new Error('conversations.list: ' + r.error)
    const canal = r.channels.find(function (c) { return c.name === nombre })
    if (canal) return canal.id
    cursor = r.response_metadata && r.response_metadata.next_cursor
  } while (cursor)
  throw new Error('canal no encontrado: ' + nombre)
}

async function main() {
  const canal = (process.argv[2] || '').replace(/^#/, '')
  const texto = process.argv.slice(3).join(' ')
  if (!canal || !texto) {
    console.error('Uso: node .claude/scripts/slack_notify.js <canal> <mensaje>')
    process.exit(2)
  }
  if (!process.env.SLACK_BOT_TOKEN) cargar_env()
  const token = process.env.SLACK_BOT_TOKEN
  if (!token) throw new Error('no hay SLACK_BOT_TOKEN (ni en el entorno ni en .env)')
  const canal_id = await buscar_canal(token, canal)
  const r = await llamar_slack('chat.postMessage', token, { body: { channel: canal_id, text: texto } })
  if (!r.ok) throw new Error('chat.postMessage: ' + r.error)
  console.log('Mensaje enviado a #' + canal + ' (ts ' + r.ts + ')')
}

main().catch(function (err) {
  console.error('Error al avisar a Slack: ' + err.message)
  process.exit(1)
})
