import { TestBed } from '@angular/core/testing'
import { Subject, of } from 'rxjs'
import { IngredientStore } from './ingredient.store'
import { IngredientService } from '../services/ingredient.service'
import type { Ingredient } from '../models/ingredient.model'

const ingredient = (id: string, restaurantId: string): Ingredient => ({
  id,
  name: `Ingrediente ${id}`,
  unit: 'kg',
  currentStock: 1,
  restaurantId,
  createdAt: '',
  updatedAt: ''
})

describe('IngredientStore', () => {
  let store: IngredientStore
  let service: { getAll: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    service = { getAll: vi.fn() }
    TestBed.configureTestingModule({
      providers: [{ provide: IngredientService, useValue: service }]
    })
    store = TestBed.inject(IngredientStore)
  })

  it('carga los ingredientes del restaurante', async () => {
    service.getAll.mockReturnValue(of([ingredient('a', '1')]))

    await store.loadByRestaurant('1')

    expect(service.getAll).toHaveBeenCalledWith('1')
    expect(store.ingredients().map(i => i.id)).toEqual(['a'])
  })

  it('vacía la lista mientras carga otro restaurante y luego muestra los nuevos', async () => {
    service.getAll.mockReturnValue(of([ingredient('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Ingredient[]>()
    service.getAll.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')

    expect(store.ingredients()).toEqual([])

    pending.next([ingredient('b', '2')])
    pending.complete()
    await loading

    expect(store.ingredients().map(i => i.id)).toEqual(['b'])
  })

  it('no muestra los ingredientes anteriores si falla la carga de otro restaurante', async () => {
    service.getAll.mockReturnValue(of([ingredient('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Ingredient[]>()
    service.getAll.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')
    pending.error(new Error('fallo'))
    await loading

    expect(store.ingredients()).toEqual([])
    expect(store.error()).not.toBeNull()
  })
})
