import { afterNextRender, Component, ElementRef, inject, Injector, OnInit, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { IngredientStore } from '../../store/ingredient.store'
import { IngredientService } from '../../services/ingredient.service'
import type { CreateIngredientDto, IngredientUnit } from '../../models/ingredient.model'
import { focusFirstInvalid } from '../../../../core/a11y/focus-first-invalid'

export type IngredientFieldErrors = Partial<Record<'name' | 'currentStock', string>>

@Component({
  selector: 'app-ingredient-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './ingredient-form.component.html',
  styleUrl: './ingredient-form.component.css'
})
export class IngredientFormComponent implements OnInit {
  private readonly store = inject(IngredientStore)
  private readonly service = inject(IngredientService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly injector = inject(Injector)

  isEditing = false
  ingredientId: string | null = null
  restaurantId: string = ''
  loading = signal(false)
  error = signal<string | null>(null)
  fieldErrors = signal<IngredientFieldErrors>({})

  units: IngredientUnit[] = ['kg', 'g', 'l', 'ml', 'unidad']

  form: CreateIngredientDto = {
    name: '',
    unit: 'kg',
    currentStock: 0
  }

  get pageTitle(): string {
    return this.isEditing ? 'Editar ingrediente' : 'Nuevo ingrediente'
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/ingredients`
  }

  ngOnInit(): void {
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    const id = this.route.snapshot.paramMap.get('id')

    if (id && this.restaurantId) {
      this.isEditing = true
      this.ingredientId = id
      this.loadIngredient()
    }
  }

  private async loadIngredient(): Promise<void> {
    this.loading.set(true)
    try {
      const ingredients = await firstValueFrom(this.service.getAll(this.restaurantId))
      const found = ingredients.find(i => i.id === this.ingredientId)
      if (found) {
        this.form = {
          name: found.name,
          unit: found.unit,
          currentStock: found.currentStock
        }
      }
    } catch {
      this.error.set('No se pudo cargar el ingrediente.')
    } finally {
      this.loading.set(false)
    }
  }

  validate(): boolean {
    const errors: IngredientFieldErrors = {}
    if (!this.form.name?.trim()) {
      errors.name = 'El nombre es obligatorio'
    }
    const stock = this.form.currentStock as number | null
    if (stock === null || Number.isNaN(Number(stock))) {
      errors.currentStock = 'El stock es obligatorio'
    } else if (stock < 0) {
      errors.currentStock = 'El stock no puede ser negativo'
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
      if (this.isEditing && this.ingredientId) {
        await this.store.update(this.restaurantId, this.ingredientId, this.form)
      } else {
        await this.store.create(this.restaurantId, this.form)
      }
      this.router.navigate(['/restaurants', this.restaurantId, 'ingredients'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al guardar el ingrediente.')
    } finally {
      this.loading.set(false)
    }
  }
}
