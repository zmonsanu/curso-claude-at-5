import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'

// Recorrido del formulario de platos usando SOLO el teclado (issue #11, T18).
// Graba un video y lo guarda en docs/evidencias/. Ningún control se pulsa con el ratón:
// toda la interacción va por page.keyboard.

const VIDEO_PATH = path.join(__dirname, '..', '..', '..', 'docs', 'evidencias', '11-formulario-platos-teclado.webm')
const PAUSE = 450

// Describe el elemento enfocado: id, aria-label o texto visible
const focused = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null
  if (!el || el === document.body) return 'body'
  return el.id || el.getAttribute('aria-label') || (el.textContent ?? '').replace(/\s+/g, ' ').trim()
})

// Pulsa Tab (o Mayús+Tab) hasta que el foco llega al elemento indicado
const tabTo = async (page: Page, target: string, key: 'Tab' | 'Shift+Tab' = 'Tab', max = 60) => {
  for (let i = 0; i < max; i++) {
    const current = await focused(page)
    if (current === target || current.includes(target)) return
    await page.keyboard.press(key)
  }
  throw new Error(`No se llegó a "${target}" con ${key}; foco en "${await focused(page)}"`)
}

const press = async (page: Page, key: string) => {
  await page.keyboard.press(key)
  await page.waitForTimeout(PAUSE)
}

const replaceText = async (page: Page, text: string) => {
  await page.keyboard.press('Control+A')
  await page.keyboard.type(text, { delay: 60 })
  await page.waitForTimeout(PAUSE)
}

test('crear un plato usando solo el teclado', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: path.join(__dirname, '..', 'test-results', 'videos'), size: { width: 1280, height: 800 } }
  })
  const page = await context.newPage()
  const dishName = `Gazpacho teclado ${new Date().toISOString().slice(11, 19)}`

  try {
    // 1. Inicio de sesión con el teclado
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'RestTek' })).toBeVisible()
    await tabTo(page, 'email')
    await page.keyboard.type('admin@resttek.com', { delay: 40 })
    await press(page, 'Tab')
    expect(await focused(page)).toBe('password')
    await page.keyboard.type('admin@resttek.com', { delay: 40 })
    await press(page, 'Enter')
    await expect(page).toHaveURL(/\/dashboard$/)

    // Llegar al formulario por el menú lateral, también con el teclado
    await tabTo(page, 'Restaurante El Gourmet')
    await press(page, 'Enter')
    await tabTo(page, 'Platos')
    await press(page, 'Enter')
    await expect(page).toHaveURL(/\/restaurants\/rest-1\/dishes$/)
    await tabTo(page, 'Nuevo plato')
    await press(page, 'Enter')
    await expect(page).toHaveURL(/\/restaurants\/rest-1\/dishes\/new$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Nuevo plato' })).toBeVisible()

    // 2. Navegación por los campos: orden de tabulación lógico y foco visible
    await tabTo(page, 'Volver a la lista de platos')
    await page.waitForTimeout(PAUSE)
    const expectedOrder = [
      'dish-name', 'dish-price', 'dish-category', 'dish-available', 'dish-description',
      'dish-new-ingredient', 'dish-new-ingredient-qty', 'Añadir ingrediente', 'Cancelar', 'Guardar'
    ]
    for (const target of expectedOrder) {
      await press(page, 'Tab')
      expect(await focused(page)).toBe(target)
    }
    // Y hacia atrás con Mayús+Tab
    for (const target of ['Cancelar', 'Añadir ingrediente', 'dish-new-ingredient-qty']) {
      await press(page, 'Shift+Tab')
      expect(await focused(page)).toBe(target)
    }

    // 3. Enviar vacío: se muestran los errores y el foco va al primer campo inválido
    await tabTo(page, 'Guardar')
    await press(page, 'Enter')
    await expect(page.locator('#dish-name-error')).toHaveText('El nombre es obligatorio')
    await expect(page.locator('#dish-price-error')).toHaveText('El precio debe ser mayor que 0')
    expect(await focused(page)).toBe('dish-name')
    await page.waitForTimeout(PAUSE * 2)

    // 4. Añadir dos ingredientes y quitar uno
    const chips = page.locator('ul[aria-label="Ingredientes añadidos"] > li')
    await tabTo(page, 'dish-new-ingredient')
    await press(page, 'ArrowDown')
    await press(page, 'Tab')
    await replaceText(page, '2')
    await press(page, 'Tab')
    expect(await focused(page)).toBe('Añadir ingrediente')
    await press(page, 'Enter')
    await expect(chips).toHaveCount(1)
    expect(await focused(page)).toBe('dish-new-ingredient')

    await press(page, 'ArrowDown')
    await press(page, 'ArrowDown')
    await press(page, 'Tab')
    await replaceText(page, '1')
    await press(page, 'Tab')
    await press(page, 'Space')
    await expect(chips).toHaveCount(2)

    await tabTo(page, 'Quitar', 'Shift+Tab')
    const removed = await focused(page)
    await press(page, 'Space')
    await expect(chips).toHaveCount(1)
    await expect(page.getByRole('button', { name: removed })).toHaveCount(0)
    expect(await focused(page)).toMatch(/^Quitar /)

    // 5. Rellenar todos los campos y crear el plato
    await tabTo(page, 'dish-name', 'Shift+Tab')
    await replaceText(page, dishName)
    await press(page, 'Tab')
    await replaceText(page, '11.5')
    await press(page, 'Tab')
    expect(await focused(page)).toBe('dish-category')
    await press(page, 'ArrowDown')
    await press(page, 'Tab')
    expect(await focused(page)).toBe('dish-available')
    await press(page, 'Tab')
    await replaceText(page, 'Sopa fría de tomate creada solo con el teclado')
    // Los errores se recalculan al reenviar (T8)
    await tabTo(page, 'Guardar')
    await press(page, 'Enter')

    // 6. El plato aparece en la lista
    await expect(page).toHaveURL(/\/restaurants\/rest-1\/dishes$/)
    const row = page.getByRole('row').filter({ hasText: dishName })
    await expect(row).toBeVisible()
    await row.scrollIntoViewIfNeeded()
    await page.waitForTimeout(PAUSE * 4)
  } finally {
    await context.close()
  }

  await page.video()?.saveAs(VIDEO_PATH)
})
