import axe from 'axe-core'

export interface AxeViolationSummary {
  id: string
  help: string
  targets: string[]
}

// Solo reglas WCAG A/AA (hasta 2.2). jsdom no calcula estilos reales: el contraste se verifica a mano.
export async function runAxe(element: HTMLElement): Promise<AxeViolationSummary[]> {
  const result = await axe.run(element, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    rules: { 'color-contrast': { enabled: false } }
  })
  return result.violations.map(v => ({
    id: v.id,
    help: v.help,
    targets: v.nodes.map(n => n.target.join(' '))
  }))
}
