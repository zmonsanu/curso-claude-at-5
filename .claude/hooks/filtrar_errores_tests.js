// Filtro de salida de vitest: lee la salida completa por stdin y escribe solo lo importante.
// - Si hay fallos: los bloques "Failed Tests" / "Failed Suites" + el resumen final.
// - Si todo pasa: solo el resumen (Test Files / Tests).
// - Si la salida no parece de vitest (p. ej. error de arranque): se deja pasar entera.

const chunks = []
process.stdin.on('data', function (c) { chunks.push(c) })
process.stdin.on('end', function () {
  const texto = Buffer.concat(chunks).toString('utf8')
  process.stdout.write(filtrar_salida(texto))
})

function quitar_ansi(s) {
  return s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
}

function filtrar_salida(texto) {
  const lineas = quitar_ansi(texto).split(/\r?\n/)

  const idx_resumen = lineas.findIndex(function (l) { return /^\s*Test Files\s/.test(l) })
  if (idx_resumen === -1) {
    return texto
  }

  const idx_errores = lineas.findIndex(function (l) { return /^⎯+\s*Failed (Tests|Suites)/.test(l) })
  const bloque_errores = idx_errores === -1 || idx_errores > idx_resumen
    ? []
    : lineas.slice(idx_errores, idx_resumen)

  const resumen = lineas.slice(idx_resumen).filter(function (l) {
    return /^\s*(Test Files|Tests|Duration)\s/.test(l)
  })

  const salida = bloque_errores.concat(resumen)
  return salida.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
