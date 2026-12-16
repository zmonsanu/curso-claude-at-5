import { TestBed } from '@angular/core/testing'
import { Subject, of } from 'rxjs'
import { EmployeeStore } from './employee.store'
import { EmployeeService } from '../services/employee.service'
import type { Employee } from '../models/employee.model'

const employee = (id: string, restaurantId: string): Employee => ({
  id,
  firstName: `Nombre ${id}`,
  lastName: 'Apellido',
  email: `${id}@resttek.com`,
  role: 'camarero',
  restaurantId
})

describe('EmployeeStore', () => {
  let store: EmployeeStore
  let service: { getByRestaurant: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    service = { getByRestaurant: vi.fn() }
    TestBed.configureTestingModule({
      providers: [{ provide: EmployeeService, useValue: service }]
    })
    store = TestBed.inject(EmployeeStore)
  })

  it('carga los empleados del restaurante', async () => {
    service.getByRestaurant.mockReturnValue(of([employee('a', '1')]))

    await store.loadByRestaurant('1')

    expect(service.getByRestaurant).toHaveBeenCalledWith('1')
    expect(store.employees().map(e => e.id)).toEqual(['a'])
  })

  it('vacía la lista mientras carga otro restaurante y luego muestra los nuevos', async () => {
    service.getByRestaurant.mockReturnValue(of([employee('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Employee[]>()
    service.getByRestaurant.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')

    expect(store.employees()).toEqual([])

    pending.next([employee('b', '2')])
    pending.complete()
    await loading

    expect(store.employees().map(e => e.id)).toEqual(['b'])
  })

  it('no muestra los empleados anteriores si falla la carga de otro restaurante', async () => {
    service.getByRestaurant.mockReturnValue(of([employee('a', '1')]))
    await store.loadByRestaurant('1')

    const pending = new Subject<Employee[]>()
    service.getByRestaurant.mockReturnValue(pending)
    const loading = store.loadByRestaurant('2')
    pending.error(new Error('fallo'))
    await loading

    expect(store.employees()).toEqual([])
    expect(store.error()).not.toBeNull()
  })
})
