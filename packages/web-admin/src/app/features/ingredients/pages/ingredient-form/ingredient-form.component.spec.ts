import { importProvidersFrom } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router'
import { ChevronLeft, LucideAngularModule } from 'lucide-angular'
import { of } from 'rxjs'
import { IngredientFormComponent } from './ingredient-form.component'
import { IngredientStore } from '../../store/ingredient.store'
import { IngredientService } from '../../services/ingredient.service'
import { runAxe } from '../../../../core/a11y/run-axe'

describe('IngredientFormComponent (accesibilidad)', () => {
  let fixture: ComponentFixture<IngredientFormComponent>
  let el: HTMLElement
  let store: { create: ReturnType<typeof vi.fn>, update: ReturnType<typeof vi.fn> }

  const $ = <T extends Element = HTMLElement>(selector: string) => el.querySelector(selector) as T

  const settle = async () => {
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  const render = async () => {
    TestBed.configureTestingModule({
      imports: [IngredientFormComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ ChevronLeft })),
        { provide: IngredientStore, useValue: store },
        { provide: IngredientService, useValue: { getAll: vi.fn().mockReturnValue(of([])) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({}) },
            parent: { snapshot: { params: { restaurantId: '1' } } }
          }
        }
      ]
    })
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    fixture = TestBed.createComponent(IngredientFormComponent)
    el = fixture.nativeElement
    await settle()
  }

  const type = async (selector: string, value: string) => {
    const input = $<HTMLInputElement>(selector)
    input.value = value
    input.dispatchEvent(new Event('input'))
    await settle()
  }

  const submit = async () => {
    $('form').dispatchEvent(new Event('submit'))
    await settle()
  }

  beforeEach(() => {
    store = { create: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined) }
  })

  describe('T11 · estructura', () => {
    it('el enlace de volver tiene nombre accesible', async () => {
      await render()

      const back = $('a[aria-label="Volver a la lista de ingredientes"]')
      expect(back.getAttribute('href')).toBe('/restaurants/1/ingredients')
      expect(back.querySelector('lucide-icon')?.getAttribute('aria-hidden')).toBe('true')
    })

    it('marca los obligatorios con asterisco y leyenda', async () => {
      await render()

      expect($('.form-legend').textContent).toContain('son obligatorios')
      for (const id of ['name', 'unit', 'currentStock']) {
        expect($(`#${id}`).hasAttribute('required')).toBe(true)
        expect($(`label[for="${id}"] .required-mark[aria-hidden="true"]`).textContent).toBe('*')
      }
    })

    it('anuncia el error de la API', async () => {
      store.create.mockRejectedValue({ error: { message: 'Error de la API' } })
      await render()
      await type('#name', 'Tomate')

      await submit()

      expect($('[role="alert"]').textContent).toContain('Error de la API')
    })

    it('sin violaciones de axe', async () => {
      await render()

      expect(await runAxe(el)).toEqual([])
    })
  })

  describe('T12 · validación', () => {
    it('con el nombre vacío no envía y asocia el error', async () => {
      await render()

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      expect($('#name').getAttribute('aria-invalid')).toBe('true')
      expect($('#name').getAttribute('aria-describedby')).toBe('name-error')
      expect($('#name-error').textContent?.trim()).toBe('El nombre es obligatorio')
      expect(document.activeElement?.id).toBe('name')
    })

    it('con stock negativo no envía y explica el error', async () => {
      await render()
      await type('#name', 'Tomate')
      await type('#currentStock', '-1')

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      expect($('#currentStock').getAttribute('aria-invalid')).toBe('true')
      expect($('#currentStock-error').textContent?.trim()).toBe('El stock no puede ser negativo')
      expect(document.activeElement?.id).toBe('currentStock')
    })

    it('con datos válidos crea el ingrediente sin errores', async () => {
      await render()
      await type('#name', 'Tomate')
      await type('#currentStock', '2')

      await submit()

      expect($('[aria-invalid="true"]')).toBeNull()
      expect(store.create).toHaveBeenCalledWith('1', expect.objectContaining({ name: 'Tomate', currentStock: 2 }))
    })

    it('sin violaciones de axe con errores', async () => {
      await render()
      await submit()

      expect(await runAxe(el)).toEqual([])
    })
  })
})
