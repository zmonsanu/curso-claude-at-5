import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, convertToParamMap } from '@angular/router'
import { BehaviorSubject } from 'rxjs'
import { EmployeeListComponent } from './employee-list.component'
import { EmployeeStore } from '../../store/employee.store'

describe('EmployeeListComponent', () => {
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>
  let store: { loadByRestaurant: ReturnType<typeof vi.fn> }

  const create = () => {
    const fixture = TestBed.createComponent(EmployeeListComponent)
    fixture.detectChanges()
    return fixture.componentInstance
  }

  beforeEach(() => {
    params = new BehaviorSubject(convertToParamMap({ restaurantId: '1' }))
    store = { loadByRestaurant: vi.fn() }
    TestBed.configureTestingModule({
      imports: [EmployeeListComponent],
      providers: [
        { provide: EmployeeStore, useValue: store },
        { provide: ActivatedRoute, useValue: { parent: { paramMap: params } } }
      ]
    })
    TestBed.overrideTemplate(EmployeeListComponent, '')
  })

  it('carga los empleados del restaurante de la ruta', () => {
    const component = create()

    expect(store.loadByRestaurant).toHaveBeenCalledWith('1')
    expect(component.restaurantId).toBe('1')
  })

  it('recarga los empleados al cambiar de restaurante', () => {
    const component = create()

    params.next(convertToParamMap({ restaurantId: '2' }))

    expect(store.loadByRestaurant).toHaveBeenLastCalledWith('2')
    expect(component.restaurantId).toBe('2')
  })
})
