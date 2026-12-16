import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap } from '@angular/router'
import { BehaviorSubject } from 'rxjs'
import { DishListComponent } from './dish-list.component'
import { DishStore } from '../../store/dish.store'

describe('DishListComponent', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>
  let store: {
    loadByRestaurant: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  }

  const create = () => {
    const fixture = TestBed.createComponent(DishListComponent)
    fixture.detectChanges()
    return fixture.componentInstance
  }

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ restaurantId: '1' }))
    store = { loadByRestaurant: vi.fn(), delete: vi.fn(), update: vi.fn() }
    TestBed.configureTestingModule({
      imports: [DishListComponent],
      providers: [
        { provide: DishStore, useValue: store },
        { provide: ActivatedRoute, useValue: { parent: { paramMap: params } } }
      ]
    })
    TestBed.overrideTemplate(DishListComponent, '')
  })

  it('carga los platos del restaurante de la ruta', () => {
    const component = create()

    expect(store.loadByRestaurant).toHaveBeenCalledWith('1')
    expect(component.restaurantId).toBe('1')
  })

  it('recarga los platos al cambiar de restaurante', () => {
    const component = create()

    params.next(convertToParamMap({ restaurantId: '2' }))

    expect(store.loadByRestaurant).toHaveBeenLastCalledWith('2')
    expect(component.restaurantId).toBe('2')
  })

  it('borra en el restaurante nuevo tras cambiar de restaurante', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const component = create()
    params.next(convertToParamMap({ restaurantId: '2' }))

    await component.onDelete('x')

    expect(store.delete).toHaveBeenCalledWith('2', 'x')
  })

  it('cambia la disponibilidad en el restaurante nuevo tras cambiar de restaurante', async () => {
    const component = create()
    params.next(convertToParamMap({ restaurantId: '2' }))

    await component.onToggleAvailable('x', { available: true })

    expect(store.update).toHaveBeenCalledWith('2', 'x', { available: false })
  })
})
