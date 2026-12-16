import { importProvidersFrom } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import { ActivatedRoute, provideRouter, Router } from '@angular/router'
import { ChevronLeft, LucideAngularModule } from 'lucide-angular'
import { EmployeeFormComponent } from './employee-form.component'
import { EmployeeStore } from '../../store/employee.store'
import { runAxe } from '../../../../core/a11y/run-axe'

describe('EmployeeFormComponent (accesibilidad)', () => {
  let fixture: ComponentFixture<EmployeeFormComponent>
  let el: HTMLElement
  let store: { create: ReturnType<typeof vi.fn> }

  const $ = <T extends Element = HTMLElement>(selector: string) => el.querySelector(selector) as T

  const settle = async () => {
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  const render = async () => {
    TestBed.configureTestingModule({
      imports: [EmployeeFormComponent],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick({ ChevronLeft })),
        { provide: EmployeeStore, useValue: store },
        { provide: ActivatedRoute, useValue: { parent: { snapshot: { params: { restaurantId: '1' } } } } }
      ]
    })
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    fixture = TestBed.createComponent(EmployeeFormComponent)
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
    await type('#firstName', 'Juan')
    await type('#lastName', 'Pérez')
    await type('#email', 'juan@resttek.com')
    await type('#password', 'secreto')
  }

  const submit = async () => {
    $('form').dispatchEvent(new Event('submit'))
    await settle()
  }

  beforeEach(() => {
    store = { create: vi.fn().mockResolvedValue(undefined) }
  })

  describe('T13 · estructura', () => {
    it('el enlace de volver tiene nombre accesible', async () => {
      await render()

      const back = $('a[aria-label="Volver a la lista de empleados"]')
      expect(back.getAttribute('href')).toBe('/restaurants/1/employees')
      expect(back.querySelector('lucide-icon')?.getAttribute('aria-hidden')).toBe('true')
    })

    it('marca los obligatorios con asterisco y leyenda', async () => {
      await render()

      expect($('.form-legend').textContent).toContain('son obligatorios')
      for (const id of ['firstName', 'lastName', 'email', 'password', 'role']) {
        expect($(`#${id}`).hasAttribute('required')).toBe(true)
        expect($(`label[for="${id}"] .required-mark[aria-hidden="true"]`).textContent).toBe('*')
      }
    })

    it('anuncia el error de la API', async () => {
      store.create.mockRejectedValue({ error: { message: 'El email ya está registrado' } })
      await render()
      await fillValid()

      await submit()

      expect($('[role="alert"]').textContent).toContain('El email ya está registrado')
    })

    it('sin violaciones de axe', async () => {
      await render()

      expect(await runAxe(el)).toEqual([])
    })
  })

  describe('T14 · validación', () => {
    it('con los campos vacíos no envía, muestra un error por campo y enfoca el primero', async () => {
      await render()

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      const expected: Record<string, string> = {
        firstName: 'El nombre es obligatorio',
        lastName: 'El apellido es obligatorio',
        email: 'El email es obligatorio',
        password: 'La contraseña es obligatoria'
      }
      for (const [id, message] of Object.entries(expected)) {
        expect($(`#${id}`).getAttribute('aria-invalid')).toBe('true')
        expect($(`#${id}`).getAttribute('aria-describedby')).toBe(`${id}-error`)
        expect($(`#${id}-error`).textContent?.trim()).toBe(message)
      }
      expect(document.activeElement?.id).toBe('firstName')
    })

    it('con un email inválido explica el error', async () => {
      await render()
      await fillValid()
      await type('#email', 'juan@')

      await submit()

      expect(store.create).not.toHaveBeenCalled()
      expect($('#email-error').textContent?.trim()).toBe('Introduce un email válido')
      expect(document.activeElement?.id).toBe('email')
    })

    it('con datos válidos crea el empleado', async () => {
      await render()
      await fillValid()

      await submit()

      expect($('[aria-invalid="true"]')).toBeNull()
      expect(store.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'juan@resttek.com', restaurantId: '1' }))
    })

    it('sin violaciones de axe con errores', async () => {
      await render()
      await submit()

      expect(await runAxe(el)).toEqual([])
    })
  })
})
