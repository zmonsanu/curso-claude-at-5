import { TestBed } from '@angular/core/testing'
import { Subject, of } from 'rxjs'
import { DishStore } from './dish.store'
import { DishService } from '../services/dish.service'
import type { Dish } from '../models/dish.model'

const dish = (id: string, restaurantId: string): Dish => ({
  id,
  name: `Plato ${id}`,
  description: null,
  price: 10,
  category: 'principal',
  available: true,
  restaurantId,
  ingredients: [],
  createdAt: '',
  updatedAt: ''
})

describe('DishStore', () => {
  let store: DishStore
  let service: { getAll: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    service = { getAll: vi.fn() }
    TestBed.configureTestingModule({
      providers: [{ provide: DishService, useValue: service }]
    })
    store = TestBed.inject(DishStore)
  })

  it('carga los platos del restaurante', async () => {
    service.getAll.mockReturnValue(of([dish('a', '1')]))

    await store.loadByRestaurant('1')

    expect(service.getAll).toHaveBeenCalledWith('1')
    expect(store.dishes().map(d => d.id)).toEqual(['a'])
  })

  it('vacía la lista mientras carga otro restaurante y luego muestra los nuevos', async () => {
    service.getAll.mockReturnValue(of([dish('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Dish[]>()
    service.getAll.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')

    expect(store.dishes()).toEqual([])

    pending.next([dish('b', '2')])
    pending.complete()
    await loading

    expect(store.dishes().map(d => d.id)).toEqual(['b'])
  })

  it('no muestra los platos anteriores si falla la carga de otro restaurante', async () => {
    service.getAll.mockReturnValue(of([dish('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Dish[]>()
    service.getAll.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')
    pending.error(new Error('fallo'))
    await loading

    expect(store.dishes()).toEqual([])
    expect(store.error()).not.toBeNull()
  })
})
