import { focusFirstInvalid } from './focus-first-invalid'

describe('focusFirstInvalid', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    container.innerHTML = `
      <input id="a" />
      <input id="b" aria-invalid="true" />
      <input id="c" aria-invalid="true" />
    `
    document.body.appendChild(container)
  })

  afterEach(() => container.remove())

  it('enfoca el primer campo inválido y devuelve true', () => {
    expect(focusFirstInvalid(container)).toBe(true)
    expect(document.activeElement?.id).toBe('b')
  })

  it('no cambia el foco ni devuelve true si no hay campos inválidos', () => {
    container.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'))
    const a = container.querySelector<HTMLInputElement>('#a')!
    a.focus()

    expect(focusFirstInvalid(container)).toBe(false)
    expect(document.activeElement).toBe(a)
  })
})
