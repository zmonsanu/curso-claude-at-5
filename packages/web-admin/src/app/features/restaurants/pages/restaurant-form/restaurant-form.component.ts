import { afterNextRender, Component, ElementRef, inject, Injector, OnInit, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { RestaurantStore } from '../../store/restaurant.store'
import { RestaurantService } from '../../services/restaurant.service'
import type { CreateRestaurantDto } from '../../models/restaurant.model'
import { focusFirstInvalid } from '../../../../core/a11y/focus-first-invalid'

export type RestaurantFieldErrors = Partial<Record<'name' | 'email' | 'address' | 'phone' | 'ownerFirstName' | 'ownerLastName', string>>

// Misma regla que restaurant.service.ts de la API
const PHONE_REGEX = /^\+?[\d\s\-()]{7,20}$/

@Component({
  selector: 'app-restaurant-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './restaurant-form.component.html',
  styleUrl: './restaurant-form.component.css'
})
export class RestaurantFormComponent implements OnInit {
  private readonly store = inject(RestaurantStore)
  private readonly service = inject(RestaurantService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly injector = inject(Injector)

  isEditing = false
  restaurantId: string | null = null
  loading = signal(false)
  error = signal<string | null>(null)
  fieldErrors = signal<RestaurantFieldErrors>({})

  form: CreateRestaurantDto = {
    name: '',
    address: '',
    email: '',
    phone: '',
    ownerFirstName: '',
    ownerLastName: '',
    logoUrl: null
  }

  get pageTitle(): string {
    return this.isEditing ? 'Editar restaurante' : 'Nuevo restaurante'
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')
    if (id) {
      this.isEditing = true
      this.restaurantId = id
      this.loadRestaurant(id)
    }
  }

  private async loadRestaurant(id: string): Promise<void> {
    this.loading.set(true)
    try {
      const restaurant = await firstValueFrom(this.service.getById(id))
      this.form = {
        name: restaurant.name,
        address: restaurant.address,
        email: restaurant.email,
        phone: restaurant.phone,
        ownerFirstName: restaurant.ownerFirstName,
        ownerLastName: restaurant.ownerLastName,
        logoUrl: restaurant.logoUrl
      }
    } catch {
      this.error.set('No se pudo cargar el restaurante.')
    } finally {
      this.loading.set(false)
    }
  }

  validate(): boolean {
    const errors: RestaurantFieldErrors = {}
    const required: [keyof RestaurantFieldErrors, string][] = [
      ['name', 'El nombre es obligatorio'],
      ['email', 'El email es obligatorio'],
      ['address', 'La dirección es obligatoria'],
      ['phone', 'El teléfono es obligatorio'],
      ['ownerFirstName', 'El nombre del propietario es obligatorio'],
      ['ownerLastName', 'El apellido del propietario es obligatorio']
    ]
    for (const [field, message] of required) {
      if (!this.form[field]?.trim()) errors[field] = message
    }
    if (!errors.phone && !PHONE_REGEX.test(this.form.phone)) {
      errors.phone = 'Introduce un teléfono válido (7-20 dígitos)'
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
      if (this.isEditing && this.restaurantId) {
        await this.store.update(this.restaurantId, this.form)
      } else {
        await this.store.create(this.form)
      }
      this.router.navigate(['/restaurants'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al guardar el restaurante.')
    } finally {
      this.loading.set(false)
    }
  }
}
