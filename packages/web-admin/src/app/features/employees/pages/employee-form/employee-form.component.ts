import { afterNextRender, Component, ElementRef, inject, Injector, OnInit, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { EmployeeStore } from '../../store/employee.store'
import type { CreateEmployeeDto, EmployeeRole } from '../../models/employee.model'
import { focusFirstInvalid } from '../../../../core/a11y/focus-first-invalid'

export type EmployeeFieldErrors = Partial<Record<'firstName' | 'lastName' | 'email' | 'password', string>>

// Misma regla que el value object Email de la API
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './employee-form.component.html',
  styleUrl: './employee-form.component.css'
})
export class EmployeeFormComponent implements OnInit {
  private readonly store = inject(EmployeeStore)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly injector = inject(Injector)

  loading = signal(false)
  error = signal<string | null>(null)
  fieldErrors = signal<EmployeeFieldErrors>({})
  restaurantId = ''

  roles: EmployeeRole[] = ['manager', 'camarero', 'cocinero']

  form: CreateEmployeeDto = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'camarero',
    restaurantId: null
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/employees`
  }

  ngOnInit(): void {
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    this.form.restaurantId = this.restaurantId || null
  }

  validate(): boolean {
    const errors: EmployeeFieldErrors = {}
    if (!this.form.firstName.trim()) {
      errors.firstName = 'El nombre es obligatorio'
    }
    if (!this.form.lastName.trim()) {
      errors.lastName = 'El apellido es obligatorio'
    }
    if (!this.form.email.trim()) {
      errors.email = 'El email es obligatorio'
    } else if (!EMAIL_REGEX.test(this.form.email)) {
      errors.email = 'Introduce un email válido'
    }
    if (!this.form.password.trim()) {
      errors.password = 'La contraseña es obligatoria'
    }
    this.fieldErrors.set(errors)
    return Object.keys(errors).length === 0
  }

  async onSubmit(): Promise<void> {
    this.error.set(null)
    if (!this.validate()) {
      afterNextRender(() => focusFirstInvalid(this.host.nativeElement), { injector: this.injector })
      return
    }
    this.loading.set(true)
    try {
      await this.store.create(this.form)
      this.router.navigate(['/restaurants', this.restaurantId, 'employees'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al crear el empleado.')
    } finally {
      this.loading.set(false)
    }
  }
}
