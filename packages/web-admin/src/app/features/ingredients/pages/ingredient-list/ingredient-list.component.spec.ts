import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap } from '@angular/router'
import { BehaviorSubject } from 'rxjs'
import { IngredientListComponent } from './ingredient-list.component'
import { IngredientStore } from '../../store/ingredient.store'

describe('IngredientListComponent', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>
  let store: { loadByRestaurant: ReturnType<typeof vi.fn>, delete: ReturnType<typeof vi.fn> }

  const create = () => {
    const fixture = TestBed.createComponent(IngredientListComponent)
    fixture.detectChanges()
    return fixture.componentInstance
  }

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ restaurantId: '1' }))
    store = { loadByRestaurant: vi.fn(), delete: vi.fn() }
    TestBed.configureTestingModule({
      imports: [IngredientListComponent],
      providers: [
        { provide: IngredientStore, useValue: store },
        { provide: ActivatedRoute, useValue: { parent: { paramMap: params } } }
      ]
    })
    TestBed.overrideTemplate(IngredientListComponent, '')
  })

  it('carga los ingredientes del restaurante de la ruta', () => {
    const component = create()

    expect(store.loadByRestaurant).toHaveBeenCalledWith('1')
    expect(component.restaurantId).toBe('1')
  })

  it('recarga los ingredientes al cambiar de restaurante', () => {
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
})
