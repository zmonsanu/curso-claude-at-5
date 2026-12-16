import { runAxe } from './run-axe'

describe('runAxe', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => container.remove())

  it('no informa de violaciones en un campo bien etiquetado', async () => {
    container.innerHTML = '<label for="x">Nombre</label><input id="x" />'

    expect(await runAxe(container)).toEqual([])
  })

  it('informa de un campo sin etiqueta', async () => {
    container.innerHTML = '<input id="x" />'

    const violations = await runAxe(container)

    expect(violations.map(v => v.id)).toContain('label')
  })
})
