import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap } from '@angular/router'
import { BehaviorSubject } from 'rxjs'
import { RestaurantDashboardComponent } from './restaurant-dashboard.component'
import { RestaurantStore } from '../../store/restaurant.store'
import type { Restaurant } from '../../models/restaurant.model'

const restaurant = (id: string, name: string): Restaurant => ({
  id,
  name,
  address: '',
  email: '',
  phone: '',
  ownerFirstName: '',
  ownerLastName: '',
  logoUrl: null,
  createdAt: '',
  updatedAt: ''
})

describe('RestaurantDashboardComponent', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>
  let restaurants: ReturnType<typeof signal<Restaurant[]>>

  const create = () => {
    const fixture = TestBed.createComponent(RestaurantDashboardComponent)
    fixture.detectChanges()
    return fixture.componentInstance
  }

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ restaurantId: '1' }))
    restaurants = signal([restaurant('1', 'Uno'), restaurant('2', 'Dos')])
    TestBed.configureTestingModule({
      imports: [RestaurantDashboardComponent],
      providers: [
        { provide: RestaurantStore, useValue: { restaurants } },
        { provide: ActivatedRoute, useValue: { parent: { paramMap: params } } }
      ]
    })
    TestBed.overrideTemplate(RestaurantDashboardComponent, '')
  })

  it('muestra el nombre del restaurante de la ruta', () => {
    const component = create()

    expect(component.restaurantName()).toBe('Uno')
  })

  it('actualiza el nombre al cambiar de restaurante', () => {
    const component = create()

    params.next(convertToParamMap({ restaurantId: '2' }))

    expect(component.restaurantId()).toBe('2')
    expect(component.restaurantName()).toBe('Dos')
  })

  it('muestra el nombre cuando los restaurantes terminan de cargarse', () => {
    restaurants.set([])
    const component = create()
    expect(component.restaurantName()).toBe('Restaurante')

    restaurants.set([restaurant('1', 'Uno')])

    expect(component.restaurantName()).toBe('Uno')
  })
})
