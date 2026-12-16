# No cargan los datos al cambiar de restaurante (ingredientes y platos)

## 1. Metadatos

| Campo         | Valor                                                        |
|---------------|--------------------------------------------------------------|
| Fecha         | 2026-12-15                                                   |
| Tipo          | bugfix                                                       |
| Issue         | #2                                                           |
| Rama git      | `2-no-cargan-datos-cambio-restaurante`                       |
| Archivo       | `plans/20261215-2-no-cargan-datos-cambio-restaurante.md`     |
| Estado        | Implementado                                                    |

## 2. Tarea

En `web-admin`, al navegar entre las mismas secciones de dos restaurantes distintos no se recargan los datos.

**Pasos para reproducir**

1. `npm run seed`, `npm run dev:api`, `npm run dev:admin` y entrar como `admin@resttek.com`.
2. En el menú lateral, abrir *Ingredientes* del restaurante 1 (`/restaurants/1/ingredients`).
3. Pulsar *Ingredientes* del restaurante 2 (`/restaurants/2/ingredients`).

- **Comportamiento actual:** la URL cambia, pero la tabla sigue mostrando los ingredientes del restaurante 1. Pasa lo mismo con *Platos* (`/restaurants/:id/dishes`).
- **Comportamiento esperado:** se cargan y muestran los ingredientes (o platos) del restaurante 2, y las acciones (crear, editar, borrar) apuntan al restaurante 2.

## 3. Contexto

**Causa:** las rutas `restaurants/:restaurantId/ingredients` y `restaurants/:restaurantId/dishes` (`packages/web-admin/src/app/app.routes.ts`) son la misma configuración de ruta para cualquier restaurante. Al cambiar solo `:restaurantId`, Angular **reutiliza** la instancia del componente: `ngOnInit` no vuelve a ejecutarse. Los componentes de lista leen el parámetro una sola vez desde el *snapshot*:

- `features/ingredients/pages/ingredient-list/ingredient-list.component.ts:20` → `this.route.parent?.snapshot.params['restaurantId']` en `ngOnInit`, y después `store.loadByRestaurant(...)`.
- `features/dishes/pages/dish-list/dish-list.component.ts:20` → el mismo patrón.

Así, `restaurantId` se queda en el valor antiguo y no se vuelve a llamar a `loadByRestaurant`. Además, `onDelete`/`onToggleAvailable` usarían el `restaurantId` antiguo.

**Factor secundario:** `IngredientStore` y `DishStore` (`features/*/store/*.store.ts`) son `providedIn: 'root'` y no vacían la lista al cambiar de restaurante, así que mientras llega la respuesta se ven los datos del restaurante anterior. `IngredientStore` ya guarda `_currentRestaurantId`, pero no lo usa.

**Restricciones:**
- Angular 21, componentes standalone, signals y `provideZonelessChangeDetection()` (`app.config.ts`).
- `web-admin` **no tiene tests** ni target `test` en `angular.json` (solo `ng build`). El `npm test` de la raíz solo ejecuta los tests de la API.
- Estilo: 4 espacios en TS (los archivos de web-admin usan 2), sin `;`, comillas simples. Se sigue el estilo del archivo que se toque.

## 4. Alcance

### Incluye

- Configurar `ng test` (Vitest, el runner por defecto de Angular 21) en `web-admin`.
- `IngredientListComponent` y `DishListComponent`: reaccionar a los cambios de `restaurantId` y recargar.
- `IngredientStore` y `DishStore`: vaciar la lista al cargar otro restaurante.
- `EmployeeListComponent`/`EmployeeStore` y `RestaurantDashboardComponent`: el mismo arreglo (respuesta del usuario).
- Tests unitarios de los stores y componentes modificados.
- Añadir los tests de `web-admin` al `npm test` de la raíz (respuesta del usuario).

### No incluye

- Los formularios (`ingredient-form`, `dish-form`, `employee-form`), aunque usan el mismo patrón de *snapshot*.
- Los cambios en la API, que funciona correctamente.

## 5. Lista de tareas

> **Metodología TDD.** Cada tarea dura 5-10 minutos y sigue este ciclo:
> 1. **Rojo:** escribe el test y comprueba que falla (`npm test -w @resttek/web-admin`).
> 2. **Verde:** escribe el código mínimo para que pase.
> 3. **Refactor:** si hace falta, mejora el código con todos los tests en verde.
> 4. **Commit:** un commit por tarea con **test + código** juntos (Conventional Commits). Solo se hace con `npm test` (API) y `npm test -w @resttek/web-admin` en verde.
>
> Antes de empezar, crea la rama `2-no-cargan-datos-cambio-restaurante` desde `main`.

- [x] **T1. Configurar tests y vaciar `IngredientStore` al cambiar de restaurante**
  - Configuración: añadir el target `test` en `packages/web-admin/angular.json` (builder `@angular/build:unit-test`), instalar `vitest` y `jsdom` como devDependencies de `web-admin`, añadir `tsconfig.spec.json` y el script `"test": "ng test --watch=false"` en `packages/web-admin/package.json`.
  - Test (`features/ingredients/store/ingredient.store.spec.ts`): con `TestBed` y un `IngredientService` falso: (a) `loadByRestaurant('1')` deja en `ingredients()` los del restaurante 1; (b) tras cargar el '1', al llamar a `loadByRestaurant('2')` con una respuesta aún pendiente, `ingredients()` está vacío (falla hoy: conserva los del '1'); (c) al resolverse, contiene los del '2'.
  - Código (`features/ingredients/store/ingredient.store.ts`): en `loadByRestaurant`, si `restaurantId !== _currentRestaurantId`, hacer `_ingredients.set([])` antes de la petición.
  - Commit: `fix(web-admin): vaciar ingredientes al cambiar de restaurante`

- [x] **T2. Vaciar `DishStore` al cambiar de restaurante**
  - Test (`features/dishes/store/dish.store.spec.ts`): los mismos casos (a), (b) y (c) que en T1, con `DishService` falso y `dishes()`.
  - Código (`features/dishes/store/dish.store.ts`): añadir `_currentRestaurantId` y vaciar `_dishes` cuando cambie.
  - Commit: `fix(web-admin): vaciar platos al cambiar de restaurante`

- [x] **T3. `IngredientListComponent` recarga al cambiar `restaurantId`**
  - Test (`features/ingredients/pages/ingredient-list/ingredient-list.component.spec.ts`): `ActivatedRoute` falso cuyo `parent.paramMap` es un `BehaviorSubject` y un `IngredientStore` falso (espía de `loadByRestaurant`). (a) Al crearse con `restaurantId = '1'` llama a `loadByRestaurant('1')`; (b) al emitir `restaurantId = '2'` llama a `loadByRestaurant('2')` y `restaurantId` vale `'2'` (falla hoy); (c) `onDelete` tras el cambio usa `'2'`.
  - Código (`ingredient-list.component.ts`): sustituir la lectura del *snapshot* en `ngOnInit` por una suscripción a `route.parent.paramMap` con `takeUntilDestroyed()` (desde `@angular/core/rxjs-interop`), que actualiza `restaurantId` y llama a `store.loadByRestaurant`.
  - Commit: `fix(web-admin): recargar ingredientes al cambiar de restaurante`

- [x] **T4. `DishListComponent` recarga al cambiar `restaurantId`**
  - Test (`features/dishes/pages/dish-list/dish-list.component.spec.ts`): los mismos casos (a), (b) y (c) que en T3, más (d): `onToggleAvailable` tras el cambio llama a `store.update('2', ...)`.
  - Código (`dish-list.component.ts`): el mismo cambio que en T3.
  - Commit: `fix(web-admin): recargar platos al cambiar de restaurante`

- [x] **T5. `EmployeeListComponent` recarga y `EmployeeStore` se vacía al cambiar de restaurante**
  - Test (`features/employees/store/employee.store.spec.ts` y `features/employees/pages/employee-list/employee-list.component.spec.ts`): los mismos casos que en T1 y T3 (sin `onDelete`).
  - Código (`employee.store.ts`, `employee-list.component.ts`): el mismo cambio que en T1 y T3.
  - Commit: `fix(web-admin): recargar empleados al cambiar de restaurante`

- [x] **T6. `RestaurantDashboardComponent` se actualiza al cambiar `restaurantId`**
  - Test (`features/restaurants/pages/restaurant-dashboard/restaurant-dashboard.component.spec.ts`): con un `RestaurantStore` falso con los restaurantes 1 y 2, al emitir `restaurantId = '2'` el nombre pasa a ser el del restaurante 2. Si los restaurantes terminan de cargarse después, el nombre se actualiza (el shell ya hace `loadAll()`, así que no hace falta `loadOne`).
  - Código (`restaurant-dashboard.component.ts`): suscripción a `route.parent.paramMap` y `restaurantName` como `computed` sobre el store y una signal `restaurantId`.
  - Commit: `fix(web-admin): actualizar el panel del restaurante al cambiar de restaurante`

- [x] **T7. Ejecutar los tests de `web-admin` desde el `npm test` de la raíz**
  - Test: no aplica (es configuración). Se verifica ejecutando `npm test` desde la raíz y comprobando que corren los tests de la API y los de web-admin.
  - Código (`package.json` raíz): `"test": "npm run test -w @resttek/api && npm run test -w @resttek/web-admin"`.
  - Commit: `chore: incluir los tests de web-admin en npm test`

## 6. Criterios de aceptación

- [ ] Pasar de `/restaurants/1/ingredients` a `/restaurants/2/ingredients` desde el menú lateral muestra los ingredientes del restaurante 2.
- [ ] Pasar de `/restaurants/1/dishes` a `/restaurants/2/dishes` muestra los platos del restaurante 2.
- [ ] El panel y los empleados también muestran los datos del restaurante seleccionado al cambiar de restaurante.
- [ ] Durante la carga del nuevo restaurante no se ven datos del anterior (se ve la lista vacía o el estado de carga).
- [ ] Tras el cambio, borrar un ingrediente/plato o cambiar su disponibilidad llama a la API con el `restaurantId` nuevo.
- [ ] Si falla la carga del nuevo restaurante se muestra el mensaje de error y no los datos del anterior.
- [ ] Entrar directamente por URL a `/restaurants/2/ingredients` sigue funcionando.
- [x] `npm test -w @resttek/web-admin`, `npm test` y `npm run build -w @resttek/web-admin` pasan.
- [ ] Hay un commit por tarea con su test y su código, y los tests pasan en cada commit.

## 7. Dudas y decisiones

### Dudas para el usuario

- [x] `employee-list` y `restaurant-dashboard` usan el mismo patrón de *snapshot* y seguramente tienen el mismo fallo. ¿Se arreglan en esta issue o se abre otra? → **Respuesta:** se arreglan en esta issue (T5 y T6).
- [x] ¿Hay que añadir los tests de `web-admin` al `npm test` de la raíz (hoy solo ejecuta la API)? → **Respuesta:** sí (T7).

### Decisiones tomadas por el agente

- Usar el número de issue #2 — **Motivo:** lo confirmó el usuario.
- Añadir la infraestructura de tests de frontend (Vitest vía `ng test`) — **Motivo:** el usuario lo eligió para poder seguir TDD. Va dentro de T1 porque es la primera tarea que la usa.
- Suscribirse a `route.parent.paramMap` en lugar de usar `withComponentInputBinding()` — **Motivo:** `restaurantId` está en la ruta padre, y el *input binding* obligaría a cambiar `paramsInheritanceStrategy` en todo el router. La suscripción es un cambio local y explícito.
- Vaciar la lista en el store además de recargar — **Motivo:** los stores son singletons (`providedIn: 'root'`), así que sin ello se ven brevemente los datos del restaurante anterior.
- Instalar `vitest@^4` solo en `web-admin` — **Motivo:** `@angular/build` 21 exige `vitest ^4`; la API sigue con la 3.
- Sin commits ni rama — **Motivo:** el proyecto no es un repositorio git; los cambios quedan en el árbol de trabajo.
- Dejar fuera los formularios — **Motivo:** se accede a ellos desde la lista del restaurante y no se navega entre restaurantes desde el propio formulario.
