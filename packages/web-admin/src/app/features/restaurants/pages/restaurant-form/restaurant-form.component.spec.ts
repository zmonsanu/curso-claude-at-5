import { importProvidersFrom } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router'
import { ChevronLeft, LucideAngularModule } from 'lucide-angular'
import { RestaurantFormComponent } from './restaurant-form.component'
import { RestaurantStore } from '../../store/restaurant.store'
import { RestaurantService } from '../../services/restaurant.service'
import { runAxe } from '../../../../core/a11y/run-axe'

describe('RestaurantFormComponent (accesibilidad)', () => {
  let fixture: ComponentFixture<RestaurantFormComponent>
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
      imports: [RestaurantFormComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ ChevronLeft })),
        { provide: RestaurantStore, useValue: store },
        { provide: RestaurantService, useValue: { getById: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } }
      ]
    })
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    fixture = TestBed.createComponent(RestaurantFormComponent)
    el = fixture.nativeElement
    await settle()
  }

  const type = async (selector: string, value: string) => {
    const input = $<HTMLInputElement>(selector)
    input.value = value
    input.dispatchEvent(new Event('input'))
    await settle()
  }

  const fillValid = async () => {
    await type('#name', 'La Trattoria')
    await type('#email', 'info@trattoria.com')
    await type('#address', 'Calle Mayor 10')
    await type('#phone', '+34 612 345 678')
    await type('#ownerFirstName', 'Carlos')
    await type('#ownerLastName', 'García')
  }

  const submit = async () => {
    $('form').dispatchEvent(new Event('submit'))
    await settle()
  }

  beforeEach(() => {
    store = { create: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined) }
  })

  describe('T15 · estructura', () => {
    it('el enlace de volver tiene nombre accesible', async () => {
      await render()

      const back = $('a[aria-label="Volver a la lista de restaurantes"]')
      expect(back.getAttribute('href')).toBe('/restaurants')
      expect(back.querySelector('lucide-icon')?.getAttribute('aria-hidden')).toBe('true')
    })

    it('marca los obligatorios con asterisco y leyenda, pero no el logo', async () => {
      await render()

      expect($('.form-legend').textContent).toContain('son obligatorios')
      for (const id of ['name', 'email', 'address', 'phone', 'ownerFirstName', 'ownerLastName']) {
        expect($(`#${id}`).hasAttribute('required')).toBe(true)
        expect($(`label[for="${id}"] .required-mark[aria-hidden="true"]`).textContent).toBe('*')
      }
      expect($('label[for="logoUrl"] .required-mark')).toBeNull()
    })

    it('anuncia el error de la API', async () => {
      store.create.mockRejectedValue({ error: { message: 'Error de la API' } })
      await render()
      await fillValid()

      await submit()

      expect($('[role="alert"]').textContent).toContain('Error de la API')
    })

    it('sin violaciones de axe', async () => {
      await render()

      expect(await runAxe(el)).toEqual([])
    })
  })

  describe('T16 · validación', () => {
    it('con los campos vacíos no envía, muestra un error por campo y enfoca el primero', async () => {
      await render()

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      const expected: Record<string, string> = {
        name: 'El nombre es obligatorio',
        email: 'El email es obligatorio',
        address: 'La dirección es obligatoria',
        phone: 'El teléfono es obligatorio',
        ownerFirstName: 'El nombre del propietario es obligatorio',
        ownerLastName: 'El apellido del propietario es obligatorio'
      }
      for (const [id, message] of Object.entries(expected)) {
        expect($(`#${id}`).getAttribute('aria-invalid')).toBe('true')
        expect($(`#${id}`).getAttribute('aria-describedby')).toBe(`${id}-error`)
        expect($(`#${id}-error`).textContent?.trim()).toBe(message)
      }
      expect($('#logoUrl').getAttribute('aria-invalid')).toBeNull()
      expect(document.activeElement?.id).toBe('name')
    })

    it('con un teléfono inválido explica el error', async () => {
      await render()
      await fillValid()
      await type('#phone', 'abc')

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      expect($('#phone-error').textContent?.trim()).toBe('Introduce un teléfono válido (7-20 dígitos)')
      expect(document.activeElement?.id).toBe('phone')
    })

    it('con datos válidos crea el restaurante', async () => {
      await render()
      await fillValid()

      await submit()

      expect($('[aria-invalid="true"]')).toBeNull()
      expect(store.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'La Trattoria' }))
    })

    it('sin violaciones de axe con errores', async () => {
      await render()
      await submit()

      expect(await runAxe(el)).toEqual([])
    })
  })
})
