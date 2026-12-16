// Hook PreToolUse (Bash): detecta que se van a lanzar los tests (npm test, vitest...)
// y reescribe el comando para que su salida pase por filtrar_errores_tests.js.
// Así a Claude solo le llegan los bloques de error y el resumen, no los tests que pasan.
// Se conserva el código de salida del comando original.

const path = require('path')

const patron_tests = /(^|[\s;&|(])(npm|pnpm|yarn)\s+(run\s+)?test(\s|$|;|&|\|)|(^|[\s;&|(])(npx\s+)?vitest(\s|$|;|&|\|)/

const chunks = []
process.stdin.on('data', function (c) { chunks.push(c) })
process.stdin.on('end', function () {
  const entrada = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  const comando = (entrada.tool_input && entrada.tool_input.command) || ''

  // No reescribir si no son tests, si ya está filtrado o si es una ejecución en modo watch
  if (!patron_tests.test(comando) || comando.includes('filtrar_errores_tests') || /--watch|\bwatch\b/.test(comando)) {
    return
  }

  const raiz = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/\\/g, '/')
  const filtro = path.posix.join(raiz, '.claude/hooks/filtrar_errores_tests.js')
  const nuevo_comando = '( ' + comando + '\n) 2>&1 | node "' + filtro + '"; exit ${PIPESTATUS[0]}'

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      permissionDecisionReason: 'Salida de tests filtrada: solo errores y resumen',
      updatedInput: Object.assign({}, entrada.tool_input, { command: nuevo_comando })
    }
  }))
})
