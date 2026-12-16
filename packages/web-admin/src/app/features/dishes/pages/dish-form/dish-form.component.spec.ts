import { importProvidersFrom, signal } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router'
import { ChevronLeft, LucideAngularModule, Plus, Trash2 } from 'lucide-angular'
import { of, throwError } from 'rxjs'
import { DishFormComponent } from './dish-form.component'
import { DishStore } from '../../store/dish.store'
import { DishService } from '../../services/dish.service'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'
import type { Dish } from '../../models/dish.model'
import type { Ingredient } from '../../../ingredients/models/ingredient.model'
import { runAxe } from '../../../../core/a11y/run-axe'

const ingredient = (id: string, name: string, unit: Ingredient['unit']): Ingredient => ({
  id, name, unit, currentStock: 1, restaurantId: '1', createdAt: '', updatedAt: ''
})

const existingDish: Dish = {
  id: 'd1',
  name: 'Ensalada',
  description: null,
  price: 8,
  category: 'entrante',
  available: true,
  restaurantId: '1',
  ingredients: [{ ingredientId: 'i1', quantity: 1 }, { ingredientId: 'i2', quantity: 2 }],
  createdAt: '',
  updatedAt: ''
}

describe('DishFormComponent (accesibilidad)', () => {
  let fixture: ComponentFixture<DishFormComponent>
  let el: HTMLElement
  let dishStore: { create: ReturnType<typeof vi.fn>, update: ReturnType<typeof vi.fn> }
  let dishService: { getById: ReturnType<typeof vi.fn> }

  const $ = <T extends Element = HTMLElement>(selector: string) => el.querySelector<T>(selector as any) as T
  const $$ = <T extends Element = HTMLElement>(selector: string) => Array.from(el.querySelectorAll<T>(selector as any)) as T[]

  const render = async (options: { id?: string } = {}) => {
    TestBed.configureTestingModule({
      imports: [DishFormComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ ChevronLeft, Plus, Trash2 })),
        { provide: DishStore, useValue: dishStore },
        { provide: DishService, useValue: dishService },
        {
          provide: IngredientStore,
          useValue: {
            ingredients: signal([ingredient('i1', 'Tomate', 'kg'), ingredient('i2', 'Queso', 'g')]),
            loadByRestaurant: vi.fn()
          }
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) },
            parent: { snapshot: { params: { restaurantId: '1' } } }
          }
        }
      ]
    })
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    fixture = TestBed.createComponent(DishFormComponent)
    el = fixture.nativeElement
    await settle()
  }

  const settle = async () => {
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  const type = async (selector: string, value: string) => {
    const input = $<HTMLInputElement>(selector)
    input.value = value
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('change'))
    await settle()
  }

  const submit = async () => {
    $('form').dispatchEvent(new Event('submit'))
    await settle()
  }

  beforeEach(() => {
    dishStore = { create: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined) }
    dishService = { getById: vi.fn().mockReturnValue(of(existingDish)) }
  })

  describe('T3 · etiquetas', () => {
    it.each([
      ['dish-name', 'Nombre del plato'],
      ['dish-price', 'Precio (€)'],
      ['dish-category', 'Categoría'],
      ['dish-available', 'Disponible'],
      ['dish-description', 'Descripción (opcional)'],
      ['dish-new-ingredient', 'Ingrediente'],
      ['dish-new-ingredient-qty', 'Cantidad']
    ])('el control #%s tiene una etiqueta asociada "%s"', async (id, text) => {
      await render()

      const label = $(`label[for="${id}"]`)
      expect(label).not.toBeNull()
      expect(label.textContent).toContain(text)
      expect(['INPUT', 'SELECT', 'TEXTAREA']).toContain($(`#${id}`)?.tagName)
    })
  })

  describe('T4 · encabezados y enlace de volver', () => {
    it('usa un h1 con el título y un h2 para los ingredientes', async () => {
      await render()

      expect($('h1').textContent?.trim()).toBe('Nuevo plato')
      expect($('h2').textContent?.trim()).toBe('Ingredientes del plato')
    })

    it('el h1 indica la edición', async () => {
      await render({ id: 'd1' })

      expect($('h1').textContent?.trim()).toBe('Editar plato')
    })

    it('el enlace de volver tiene nombre accesible', async () => {
      await render()

      const back = $<HTMLAnchorElement>('a[aria-label="Volver a la lista de platos"]')
      expect(back).not.toBeNull()
      expect(back.getAttribute('href')).toBe('/restaurants/1/dishes')
    })

    it('los iconos son decorativos', async () => {
      await render({ id: 'd1' })

      const icons = $$('lucide-icon')
      expect(icons.length).toBeGreaterThan(0)
      icons.forEach(icon => expect(icon.getAttribute('aria-hidden')).toBe('true'))
    })
  })

  describe('T5 · envío con teclado', () => {
    it('es un formulario con botón de envío nativo', async () => {
      await render()

      expect($('form[novalidate]')).not.toBeNull()
      const save = $<HTMLButtonElement>('button[type="submit"]')
      expect(save.textContent?.trim()).toBe('Guardar')
    })

    it('al enviar con datos válidos crea el plato', async () => {
      await render()
      await type('#dish-name', 'Gazpacho')
      await type('#dish-price', '6.5')

      await submit()

      expect(dishStore.create).toHaveBeenCalledWith('1', expect.objectContaining({ name: 'Gazpacho', price: 6.5 }))
    })

    it('al enviar en edición actualiza el plato', async () => {
      await render({ id: 'd1' })

      await submit()

      expect(dishStore.update).toHaveBeenCalledWith('1', 'd1', expect.objectContaining({ name: 'Ensalada' }))
    })

    it('mientras guarda, el botón está deshabilitado', async () => {
      await render()

      fixture.componentInstance.loading.set(true)
      await settle()

      const save = $<HTMLButtonElement>('button[type="submit"]')
      expect(save.disabled).toBe(true)
      expect(save.textContent?.trim()).toBe('Guardando...')
    })

    it('cancelar es un enlace a la lista', async () => {
      await render()

      const cancel = $$<HTMLAnchorElement>('a').find(a => a.textContent?.trim() === 'Cancelar')
      expect(cancel?.getAttribute('href')).toBe('/restaurants/1/dishes')
    })
  })

  const removeButton = (name: string) => $<HTMLButtonElement>(`button[aria-label="Quitar ${name}"]`)

  describe('T6 · añadir ingrediente', () => {
    it('el botón de añadir es nativo, tiene nombre y no envía el formulario', async () => {
      await render()
      await type('#dish-new-ingredient', 'i1')
      await type('#dish-new-ingredient-qty', '3')

      const add = $<HTMLButtonElement>('button[type="button"][aria-label="Añadir ingrediente"]')
      add.click()
      await settle()

      expect($$('.ingredient-chip').map(c => c.textContent)).toEqual([expect.stringContaining('Tomate (kg) — 3')])
      expect(dishStore.create).not.toHaveBeenCalled()
    })

    it('tras añadir, el foco vuelve al selector de ingrediente', async () => {
      await render()
      await type('#dish-new-ingredient', 'i1')

      $<HTMLButtonElement>('button[aria-label="Añadir ingrediente"]').click()
      await settle()

      expect(document.activeElement?.id).toBe('dish-new-ingredient')
    })
  })

  describe('T7 · quitar ingrediente', () => {
    it('los ingredientes añadidos son una lista con botones de quitar con nombre', async () => {
      await render({ id: 'd1' })

      expect($$('ul[aria-label="Ingredientes añadidos"] > li')).toHaveLength(2)
      expect(removeButton('Tomate (kg)').type).toBe('button')
      expect(removeButton('Queso (g)').type).toBe('button')
    })

    it('quitar no envía el formulario y el foco pasa al siguiente botón de quitar', async () => {
      await render({ id: 'd1' })

      removeButton('Tomate (kg)').click()
      await settle()

      expect($$('ul[aria-label="Ingredientes añadidos"] > li')).toHaveLength(1)
      expect(dishStore.update).not.toHaveBeenCalled()
      expect(document.activeElement).toBe(removeButton('Queso (g)'))
    })

    it('al quitar el último, el foco pasa al anterior', async () => {
      await render({ id: 'd1' })

      removeButton('Queso (g)').click()
      await settle()

      expect(document.activeElement).toBe(removeButton('Tomate (kg)'))
    })

    it('si no quedan ingredientes, el foco pasa al selector', async () => {
      await render({ id: 'd1' })
      removeButton('Tomate (kg)').click()
      await settle()

      removeButton('Queso (g)').click()
      await settle()

      expect($('ul[aria-label="Ingredientes añadidos"]')).toBeNull()
      expect(document.activeElement?.id).toBe('dish-new-ingredient')
    })
  })

  describe('T8 · obligatorios y validación', () => {
    it('marca los campos obligatorios con asterisco y leyenda', async () => {
      await render()

      expect($('.form-legend').textContent).toContain('son obligatorios')
      for (const id of ['dish-name', 'dish-price']) {
        expect($(`#${id}`).hasAttribute('required')).toBe(true)
        const mark = $(`label[for="${id}"] .required-mark`)
        expect(mark.textContent).toBe('*')
        expect(mark.getAttribute('aria-hidden')).toBe('true')
      }
    })

    it('con el nombre vacío no envía, marca el campo y le asocia el error', async () => {
      await render()
      await type('#dish-price', '5')

      await submit()

      expect(dishStore.create).not.toHaveBeenCalled()
      const name = $('#dish-name')
      expect(name.getAttribute('aria-invalid')).toBe('true')
      expect(name.getAttribute('aria-describedby')).toBe('dish-name-error')
      expect($('#dish-name-error').textContent?.trim()).toBe('El nombre es obligatorio')
      expect(document.activeElement).toBe(name)
    })

    it('con el precio <= 0 no envía y explica el error', async () => {
      await render()
      await type('#dish-name', 'Gazpacho')
      await type('#dish-price', '0')

      await submit()

      expect(dishStore.create).not.toHaveBeenCalled()
      expect($('#dish-price').getAttribute('aria-invalid')).toBe('true')
      expect($('#dish-price-error').textContent?.trim()).toBe('El precio debe ser mayor que 0')
      expect(document.activeElement?.id).toBe('dish-price')
    })

    it('con varios errores, el foco va al primero', async () => {
      await render()

      await submit()

      expect($('#dish-name-error')).not.toBeNull()
      expect($('#dish-price-error')).not.toBeNull()
      expect(document.activeElement?.id).toBe('dish-name')
    })

    it('al corregir y reenviar desaparecen los errores', async () => {
      await render()
      await submit()

      await type('#dish-name', 'Gazpacho')
      await type('#dish-price', '6')
      await submit()

      expect($('[aria-invalid="true"]')).toBeNull()
      expect($('.field-error')).toBeNull()
      expect(dishStore.create).toHaveBeenCalled()
    })
  })

  describe('T9 · error general anunciado', () => {
    it('anuncia el error de la API', async () => {
      dishStore.create.mockRejectedValue({ error: { message: 'Ya existe un plato con ese nombre' } })
      await render()
      await type('#dish-name', 'Gazpacho')
      await type('#dish-price', '6')

      await submit()

      expect($('[role="alert"]').textContent).toContain('Ya existe un plato con ese nombre')
    })

    it('anuncia el error al cargar el plato', async () => {
      dishService.getById.mockReturnValue(throwError(() => new Error('fallo')))
      await render({ id: 'd1' })

      expect($('[role="alert"]').textContent).toContain('No se pudo cargar el plato.')
    })
  })

  describe('T10 · axe-core', () => {
    it('sin violaciones en un plato nuevo', async () => {
      await render()

      expect(await runAxe(el)).toEqual([])
    })

    it('sin violaciones en edición con ingredientes', async () => {
      await render({ id: 'd1' })

      expect(await runAxe(el)).toEqual([])
    })

    it('sin violaciones con errores de validación', async () => {
      await render()
      await submit()

      expect(await runAxe(el)).toEqual([])
    })
  })
})
