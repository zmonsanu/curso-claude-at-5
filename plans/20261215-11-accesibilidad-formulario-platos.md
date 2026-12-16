# Accesibilizar los formularios de web-admin (WCAG 2.2 AA)

## 1. Metadatos

| Campo         | Valor                                                      |
|---------------|------------------------------------------------------------|
| Fecha         | 2026-12-15                                                 |
| Tipo          | feature                                                    |
| Issue         | #11                                                        |
| Rama git      | `11-accesibilidad-formulario-platos`                       |
| Archivo       | `plans/20261215-11-accesibilidad-formulario-platos.md`     |
| Estado        | Implementado parcialmente                                                  |

## 2. Tarea

Hacer accesible el formulario de creación y edición de platos de `web-admin` (`/restaurants/:restaurantId/dishes/new` y `.../dishes/:id/edit`) siguiendo WCAG 2.2 nivel AA. Por decisión del usuario, el alcance se amplía a **los demás formularios de web-admin**: ingredientes, empleados y restaurantes.

Requisito explícito de la issue: completar y enviar el formulario **solo con el teclado**, con un **orden de tabulación lógico** y un **foco visible**.

## 3. Contexto

### Formulario de platos (`features/dishes/pages/dish-form/`)

Es el que está peor. Problemas verificados en el código, con el criterio WCAG que incumplen:

| # | Problema | Criterio WCAG |
|---|---|---|
| 1 | *Guardar*, *Cancelar*, *Añadir ingrediente* y *Quitar ingrediente* son `<div>` con `(click)`: no reciben foco ni responden a Enter/Espacio. **No se puede enviar el formulario con el teclado.** | 2.1.1, 4.1.2 |
| 2 | No hay elemento `<form>`: Enter en un campo no envía. | 2.1.1 |
| 3 | Las etiquetas son `<div class="fake-label">` sin asociar a su control. El ingrediente y la cantidad no tienen etiqueta (solo *placeholder*). | 1.3.1, 3.3.2, 4.1.2 |
| 4 | El enlace de volver y los botones de icono no tienen nombre accesible. | 2.4.4, 4.1.2, 1.1.1 |
| 5 | El título y la sección de ingredientes son `<div>`, no encabezados. | 1.3.1, 2.4.6 |
| 6 | No se indican los campos obligatorios ni hay validación por campo. La API exige nombre no vacío y precio > 0 (`api/src/services/dish.service.ts:100-104`). | 3.3.1, 3.3.2, 3.3.3 |
| 7 | El botón de quitar mide unos 16×16 px. | 2.5.8 (mínimo 24×24) |
| 8 | Tras quitar un ingrediente, el foco cae en el `body`. | 2.4.3 |

### Formularios de ingredientes, empleados y restaurantes

Los tres ya usan `<form (ngSubmit)>`, `<label for>`, `<button type="submit">` y `<a>` para *Cancelar*, así que ya se pueden enviar con el teclado. Les falta:
- Nombre accesible en el enlace de volver (solo tiene el icono `chevron-left`).
- `role="alert"` en `.alert-error`.
- Indicar los campos obligatorios: hoy tienen `required` nativo, sin indicación visible ni leyenda.
- Validación accesible por campo. Hoy dependen de las burbujas nativas del navegador y de los mensajes de la API. Reglas de la API:
  - **Ingrediente:** nombre no vacío y stock ≥ 0 (`ingredient.service.ts:84-88`).
  - **Empleado:** nombre, apellido y contraseña no vacíos, email válido y rol válido (`contexts/employee/domain/Employee.ts:44-51`, `shared/domain/value-objects/Email.ts`).
  - **Restaurante:** nombre, dirección y nombre y apellido del propietario no vacíos, y teléfono con `/^\+?[\d\s\-()]{7,20}$/` (`restaurant.service.ts:105-120`). El email lleva `required` en la plantilla, pero la API no lo valida.

### Estilos globales (`packages/web-admin/src/styles.css`, comunes a todos los formularios)

- `button { outline: none }` y `.form-control:focus { outline: none }`. En los campos, el foco solo se nota por el cambio de color del borde y un halo del 15 % de opacidad. En los botones no se nota nada. → 2.4.7
- Contraste del *placeholder* (`--text-muted` #5c6378 sobre `--bg-input` #1e2231): 2,64:1, por debajo de 4,5:1. → 1.4.3
- Contraste de referencia: `--text-secondary` #8b92a8 sobre `--bg-card` da 5,36:1 y `--border-focus` #4ade80 sobre `--bg-card` da 9,53:1.

### Tests

`web-admin` ya tiene `ng test` (Vitest 4 + jsdom, `*.spec.ts`), y el `npm test` de la raíz lo ejecuta. Para renderizar la plantilla real hay que registrar en el `TestBed` los iconos de `lucide-angular` que se usen (`importProvidersFrom(LucideAngularModule.pick({ ... }))`).

**Nota:** el proyecto no es un repositorio git. La rama y los commits solo se podrán hacer si se inicializa uno.

## 4. Alcance

### Incluye

- **Formulario de platos:** etiquetas, encabezados, botones y enlaces nativos con nombre accesible, `<form>` enviable con el teclado, gestión del foco en los ingredientes y tamaño mínimo del botón de quitar.
- **Los cuatro formularios:**
  - Campos obligatorios marcados con asterisco y leyenda "Los campos marcados con * son obligatorios".
  - Validación accesible con las reglas de la API: `aria-invalid`, `aria-describedby`, mensaje por campo y foco en el primer campo inválido.
  - Error general con `role="alert"`.
  - Enlace de volver con nombre accesible.
- **Estilos globales:** `:focus-visible`, `.sr-only`, `.required-mark`, `.form-legend`, `.field-error` y contraste del *placeholder*.
- **Utilidad compartida** `focusFirstInvalid` para mover el foco al primer campo inválido.
- **Test con `axe-core`** de cada formulario.
- **Documentación** de las pautas.
- **Video con Playwright** del formulario de platos usado solo con el teclado (criterio de aceptación añadido por el usuario).

### No incluye

- Una auditoría de pantallas que no son formularios (menú lateral, listas, panel) ni de los formularios de `web-shared` (login y registro).
- Las apps `web-empleados` y `web-clientes`.
- Las pruebas con lectores de pantalla reales: se recomiendan como verificación manual.

## 5. Lista de tareas

> **Metodología TDD.** Cada tarea dura 5-10 minutos y sigue este ciclo:
> 1. **Rojo:** escribe el test y comprueba que falla (`npm test -w @resttek/web-admin`).
> 2. **Verde:** escribe el código mínimo para que pase.
> 3. **Refactor:** si hace falta, mejora el código con todos los tests en verde.
> 4. **Commit:** un commit por tarea con **test + código** juntos (Conventional Commits). Solo se hace con `npm test` en verde.
>
> Antes de empezar, crea la rama `11-accesibilidad-formulario-platos` desde `main`.

**Convención común para los campos obligatorios.** Etiqueta `Nombre <span class="required-mark" aria-hidden="true">*</span>`, más `required` en el control, que es lo que anuncian los lectores de pantalla. Al principio de cada formulario, `<p class="form-legend">Los campos marcados con <span aria-hidden="true">*</span> son obligatorios</p>`.

**Convención común para los errores.** `aria-invalid="true"`, `aria-describedby="<id>-error"` y `<p id="<id>-error" class="field-error">`. El `<form>` lleva `novalidate`.

### Configuración y estilos compartidos

- [x] **T1. Utilidad `focusFirstInvalid` (e instalación de axe-core)**
  - Test (`core/a11y/focus-first-invalid.spec.ts`): con un contenedor que tiene tres campos, el segundo y el tercero con `aria-invalid="true"`, `focusFirstInvalid(contenedor)` enfoca el segundo. Sin campos inválidos no cambia el foco y devuelve `false`.
  - Código (`core/a11y/focus-first-invalid.ts`): función que busca `[aria-invalid="true"]` y hace `focus()`. Instalar `axe-core` como devDependency de `web-admin` y añadir el helper de test `core/a11y/run-axe.ts`, que ejecuta `axe.run` (solo reglas WCAG A/AA) con la regla `color-contrast` desactivada (no funciona en jsdom; la cubre T2).
  - Commit: `feat(web-admin): utilidades de accesibilidad para formularios`

- [x] **T2. Estilos globales: foco visible, contraste y clases de apoyo (CSS)**
  - Test: **excepción justificada.** jsdom no aplica hojas de estilo ni calcula contraste o tamaños, así que no hay un test unitario fiable. Se verifica a mano en cada formulario:
    - Tab y Mayús+Tab muestran un contorno de ≥ 2 px con ≥ 3:1 en todos los elementos.
    - El contraste del *placeholder* es ≥ 4,5:1 (DevTools).
    - El asterisco y los mensajes de error tienen ≥ 4,5:1.
  - Código (`src/styles.css`):
    - Quitar `outline: none` de `button` y de `.form-control:focus`.
    - Añadir `:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px }` para `a`, `button`, `.btn`, `input`, `select` y `textarea`.
    - Cambiar el color del *placeholder* a `--text-secondary`.
    - Añadir las clases `.sr-only`, `.required-mark` y `.form-legend`, y `.field-error` con un rojo de ≥ 4,5:1 sobre `--bg-card`.
  - Commit: `style(web-admin): foco visible, contraste y estilos de formularios accesibles`

### Formulario de platos

Los tests de T3-T10 van en `features/dishes/pages/dish-form/dish-form.component.spec.ts`. Usan la plantilla real, con `DishStore`, `DishService` e `IngredientStore` falsos y un `ActivatedRoute` con `restaurantId = '1'`. En los casos de edición, la ruta tiene además `id`.

- [x] **T3. Etiquetas asociadas a todos los controles**
  - Test: para cada control (nombre, precio, categoría, disponible, descripción, ingrediente y cantidad) existe un `<label for>` que apunta a su `id`, con el texto esperado.
  - Código: cambiar los `div.fake-label` por `<label for>` y añadir los `id`. El ingrediente y la cantidad llevan etiquetas `.sr-only`. Borrar `.fake-label` del CSS.
  - Commit: `feat(web-admin): asociar etiquetas a los campos del formulario de platos`

- [x] **T4. Encabezados y enlace de volver con nombre accesible**
  - Test: hay un `h1` con "Nuevo plato" (o "Editar plato") y un `h2` "Ingredientes del plato". El enlace de volver tiene `aria-label="Volver a la lista de platos"`. Todos los `lucide-icon` tienen `aria-hidden="true"`.
  - Código: `fake-title` → `h1` y `fake-subtitle` → `h2`, ajustando el CSS. Añadir el `aria-label` y el `aria-hidden`.
  - Commit: `feat(web-admin): encabezados y enlace de volver accesibles en el formulario de platos`

- [x] **T5. Formulario enviable con el teclado**
  - Test: (a) existe un `<form novalidate>` y *Guardar* es `<button type="submit">`. (b) Con datos válidos, el evento `submit` llama a `store.create('1', ...)`, o a `store.update(...)` en edición. (c) Con `loading()` en `true`, el botón está `disabled` y muestra "Guardando...". (d) *Cancelar* es un `<a>` con `href` a la lista.
  - Código: añadir `<form (ngSubmit)="onSubmit()" novalidate>`, el botón `submit` con `[disabled]="loading()"` y el enlace *Cancelar*. El ingrediente y la cantidad llevan `[ngModelOptions]="{ standalone: true }"`.
  - Commit: `feat(web-admin): permitir enviar el formulario de platos con el teclado`

- [x] **T6. Añadir ingrediente con un botón accesible**
  - Test: (a) *Añadir* es un `<button type="button" aria-label="Añadir ingrediente">`. (b) Añade el chip y no envía el formulario. (c) Tras añadir, el foco vuelve al selector de ingrediente.
  - Código: botón nativo y `viewChild` del selector para hacer `focus()` en `addIngredient`.
  - Commit: `feat(web-admin): botón accesible para añadir ingredientes al plato`

- [x] **T7. Quitar ingrediente con un botón accesible y sin perder el foco**
  - Test: (a) cada chip tiene un `<button type="button" aria-label="Quitar <ingrediente>">`. (b) Quita el chip y no envía el formulario. (c) El foco pasa al botón de quitar siguiente o al anterior. Si no quedan chips, pasa al selector. (d) Los chips forman una `ul` con `aria-label="Ingredientes añadidos"`.
  - Código: chips como `<ul>/<li>`, `viewChildren` de los botones y foco en `afterNextRender`. `.chip-remove` con un mínimo de 24×24 px.
  - Commit: `feat(web-admin): botón accesible para quitar ingredientes del plato`

- [x] **T8. Campos obligatorios y validación accesible de nombre y precio**
  - Test: (a) nombre y precio llevan `required` y un asterisco `aria-hidden`, y existe la leyenda de obligatorios. (b) Al enviar con el nombre vacío, no se llama al store, el campo tiene `aria-invalid="true"` y su `aria-describedby` apunta a "El nombre es obligatorio". (c) Con precio ≤ 0: "El precio debe ser mayor que 0". (d) El foco va al primer campo inválido. (e) Al corregir y reenviar desaparecen los errores.
  - Código: signal `fieldErrors` y método `validate()` en el componente. `onSubmit` valida y llama a `focusFirstInvalid` tras el render. Marcar los campos en la plantilla.
  - Commit: `feat(web-admin): validación accesible del formulario de platos`

- [x] **T9. Error general anunciado**
  - Test: si `store.create` rechaza con un mensaje, aparece un `role="alert"` con el mensaje. Lo mismo si falla la carga en edición.
  - Código: añadir `role="alert"` al `div.alert-error`.
  - Commit: `feat(web-admin): anunciar los errores del formulario de platos`

- [x] **T10. axe-core en el formulario de platos**
  - Test: `expectNoAxeViolations` sobre tres estados (nuevo vacío; edición con ingredientes; con errores de validación).
  - Código: corregir lo que señale axe. Si no señala nada, la tarea solo añade el test de regresión. Es una excepción justificada a "no tareas de solo test", porque protege T3-T9.
  - Commit: `test(web-admin): comprobación axe del formulario de platos`

### Formulario de ingredientes

- [x] **T11. Enlace de volver, obligatorios y error anunciado (ingredientes)**
  - Test (`features/ingredients/pages/ingredient-form/ingredient-form.component.spec.ts`): el enlace de volver tiene `aria-label="Volver a la lista de ingredientes"` y el icono es `aria-hidden`. Nombre, unidad y stock tienen asterisco y existe la leyenda. Un fallo de `store.create` muestra un `role="alert"`. axe no informa de violaciones.
  - Código (`ingredient-form.component.html`): `aria-label`, `aria-hidden`, marcas de obligatorio, leyenda y `role="alert"`.
  - Commit: `feat(web-admin): formulario de ingredientes accesible`

- [x] **T12. Validación accesible (ingredientes)**
  - Test: el nombre vacío da "El nombre es obligatorio" y un stock negativo da "El stock no puede ser negativo", con `aria-invalid`/`aria-describedby`, foco en el primer campo inválido y sin llamada al store. axe tampoco informa de violaciones en el estado con errores.
  - Código: `novalidate`, `fieldErrors`, `validate()` y `focusFirstInvalid` en `ingredient-form.component.ts`.
  - Commit: `feat(web-admin): validación accesible del formulario de ingredientes`

### Formulario de empleados

- [x] **T13. Enlace de volver, obligatorios y error anunciado (empleados)**
  - Test (`features/employees/pages/employee-form/employee-form.component.spec.ts`): `aria-label="Volver a la lista de empleados"`, icono `aria-hidden`, asterisco en los cinco campos, leyenda, `role="alert"` ante un fallo (por ejemplo, un email duplicado) y axe sin violaciones.
  - Código (`employee-form.component.html`): lo mismo que en T11.
  - Commit: `feat(web-admin): formulario de empleados accesible`

- [x] **T14. Validación accesible (empleados)**
  - Test: nombre, apellido y contraseña vacíos dan "<Campo> es obligatorio". Un email inválido da "Introduce un email válido". Se comprueban `aria-invalid`/`aria-describedby`, el foco en el primer campo inválido y que no se llama al store.
  - Código: `novalidate`, `fieldErrors`, `validate()` y `focusFirstInvalid` en `employee-form.component.ts`.
  - Commit: `feat(web-admin): validación accesible del formulario de empleados`

### Formulario de restaurantes

- [x] **T15. Enlace de volver, obligatorios y error anunciado (restaurantes)**
  - Test (`features/restaurants/pages/restaurant-form/restaurant-form.component.spec.ts`): `aria-label="Volver a la lista de restaurantes"`, icono `aria-hidden`, asterisco en los seis campos obligatorios (no en el logo), leyenda, `role="alert"` ante un fallo y axe sin violaciones.
  - Código (`restaurant-form.component.html`): lo mismo que en T11.
  - Commit: `feat(web-admin): formulario de restaurantes accesible`

- [x] **T16. Validación accesible (restaurantes)**
  - Test: nombre, dirección, email y nombre y apellido del propietario vacíos dan "<Campo> es obligatorio". Un teléfono que no cumple el patrón da "Introduce un teléfono válido (7-20 dígitos)". Se comprueban `aria-invalid`/`aria-describedby`, el foco en el primer campo inválido y que no se llama al store.
  - Código: `novalidate`, `fieldErrors`, `validate()` y `focusFirstInvalid` en `restaurant-form.component.ts`.
  - Commit: `feat(web-admin): validación accesible del formulario de restaurantes`

### Documentación

- [x] **T17. Documentar las pautas de accesibilidad de formularios**
  - Test: no aplica (documentación).
  - Código: sección en `docs/arquitectura/arquitectura-frontend.md` con las convenciones: `label for`, botones nativos, asterisco y leyenda, `.sr-only`, `:focus-visible`, `role="alert"`, `aria-invalid`/`aria-describedby`, `focusFirstInvalid` y test con axe. Actualizar `CLAUDE.md` si cambia algo de los tests.
  - Commit: `docs: pautas de accesibilidad en formularios de web-admin`

### Evidencia en vídeo (criterio añadido por el usuario)

- [x] **T18. Video con Playwright del formulario de platos usado solo con el teclado**
  - Test (`packages/web-admin/e2e/dish-form-keyboard.e2e.ts`): un recorrido de Playwright que graba un video (`video: 'on'`, 1280×800) y **solo usa `page.keyboard`**: Tab, Mayús+Tab, flechas, Espacio, Enter y escritura. No hay `click()` ni `fill()` sobre los controles del formulario. Además funciona como test e2e: cada paso tiene su `expect`.
    1. Abre `/login` e inicia sesión con `admin@resttek.com` **usando el teclado** (Tab hasta email y contraseña, escritura y Enter). Desde ahí llega al formulario `/restaurants/rest-1/dishes/new`. Si no se puede llegar con Tab por el menú, se navega por URL (`page.goto`, que no es interacción con el formulario).
    2. Recorre los campos con Tab, con una pausa breve en cada uno para que se vea el contorno de foco, y vuelve atrás con Mayús+Tab. Comprueba en cada paso el `document.activeElement` esperado (volver → nombre → precio → categoría → disponible → descripción → ingrediente → cantidad → añadir → cancelar → guardar).
    3. Enfoca *Guardar* y pulsa Enter con los campos vacíos. Comprueba que se ven "El nombre es obligatorio" y "El precio debe ser mayor que 0", y que el foco está en *Nombre*.
    4. Añade dos ingredientes: en el selector elige con las flechas, escribe la cantidad y pulsa Enter/Espacio en *Añadir*. Comprueba que hay 2 chips.
    5. Quita uno con Tab hasta su botón *Quitar …* y Espacio. Comprueba que queda 1 chip y que el foco no está en el `body`.
    6. Rellena todos los campos: nombre único (con marca de tiempo), precio, categoría con las flechas, disponible y descripción. Envía con Enter.
    7. Comprueba que navega a `/restaurants/rest-1/dishes` y que el plato aparece en la lista. Se hace una pausa final para que se vea en el video.
  - Código:
    - Instalar `@playwright/test` como devDependency de `web-admin` y descargar Chromium (`npx playwright install chromium`).
    - Crear `packages/web-admin/playwright.config.ts` con `baseURL: http://localhost:4200`, `video: 'on'`, `outputDir` y `webServer` que levanta la API (`npm run dev:api`) y web-admin (`npm run dev:admin`), reutilizando los que ya estén en marcha.
    - Añadir el script `"e2e:video": "playwright test"` en `packages/web-admin/package.json`. Requiere `npm run seed` antes.
    - Al terminar, copiar el video a `docs/evidencias/11-formulario-platos-teclado.webm` (versionado) y añadir `test-results/` y `playwright-report/` de `web-admin` al `.gitignore`.
    - Excluir `e2e/` de `tsconfig.app.json`, para no romper `ng build`, y de los specs de Vitest (usa la extensión `.e2e.ts`, no `.spec.ts`).
  - Commit: `test(web-admin): video e2e del formulario de platos usado con teclado`

## 6. Criterios de aceptación

- [x] Se puede crear un plato completo (con dos ingredientes) usando solo el teclado: Tab, Mayús+Tab, flechas, Espacio y Enter. _Validado: el e2e `dish-form-keyboard` añade dos ingredientes y crea el plato solo con el teclado. Se guarda con uno porque el guion del video pide quitar el otro antes._
- [x] Se puede editar un plato y quitar un ingrediente usando solo el teclado, sin que el foco se pierda. _Validado: recorrido Playwright temporal sobre el plato creado: Tab hasta *Quitar*, Espacio, el foco pasa al selector y se guarda con Enter._
- [x] En el formulario de platos, el orden de tabulación es: volver → nombre → precio → categoría → disponible → descripción → quitar de cada chip → ingrediente → cantidad → añadir → cancelar → guardar. Ningún formulario tiene `tabindex` positivos. _Validado: el e2e comprueba con `expect` cada paso de Tab y Mayús+Tab. `grep` no encuentra `tabindex` positivos en web-admin._
- [x] En los cuatro formularios, todo elemento enfocado muestra un contorno visible de ≥ 2 px con contraste ≥ 3:1. _Validado: Playwright mide un contorno de 2 px sólido con contraste de 7,4:1 a 9,5:1 en el primer campo, *Guardar*/*Crear empleado* y *Cancelar* de los cuatro formularios._
- [x] En los cuatro formularios, los campos obligatorios llevan asterisco y está la leyenda "Los campos marcados con * son obligatorios".
- [x] En los cuatro formularios, al enviar datos inválidos según las reglas de la API, no se llama a la API, cada campo muestra su error asociado y el foco va al primer campo inválido.
- [x] En los cuatro formularios, los errores de la API se anuncian (`role="alert"`) y el enlace de volver tiene nombre accesible.
- [x] El *placeholder* tiene un contraste ≥ 4,5:1 y el botón de quitar ingrediente mide ≥ 24×24 px. _Validado: Playwright mide 5,10:1 en el placeholder y un botón de quitar de 24×24 px._
- [x] axe-core no informa de violaciones en los estados probados de los cuatro formularios.
- [x] `npm test` (API + web-admin) y `npm run build -w @resttek/web-admin` pasan.
- [x] Existe un video grabado con Playwright en el que el formulario de platos se usa **solo con el teclado**. En él se ve, en este orden: _Validado: `docs/evidencias/11-formulario-platos-teclado.webm` (41 s). El recorrido pasa y falla si *Añadir* vuelve a ser un `<div>`._
  1. El inicio de sesión hecho con el teclado.
  2. La navegación por los campos con el foco visible.
  3. El envío del formulario vacío y los errores de validación.
  4. Cómo se añaden dos ingredientes y se quita uno.
  5. Cómo se rellenan todos los campos y se crea el plato.
  6. El plato creado en la lista de platos.

  El video está en `docs/evidencias/11-formulario-platos-teclado.webm` y el recorrido (`npm run e2e:video -w @resttek/web-admin`) pasa sin errores.
- [ ] Hay un commit por tarea con su test y su código, y `npm test` pasa en cada commit. _No se cumple: el proyecto no tenía git durante T1-T17. Al inicializarlo, esas tareas quedaron en el commit inicial `69a6653`. Solo T18 tiene su propio commit._

## 7. Dudas y decisiones

### Dudas para el usuario

- [x] ¿Se aplica el mismo tratamiento a los demás formularios de web-admin? → **Respuesta:** sí, en esta tarea (T11-T16).
- [x] ¿Se puede añadir `axe-core` como devDependency? → **Respuesta:** sí (T1).
- [x] ¿El foco visible y el *placeholder* se cambian en `styles.css` global? → **Respuesta:** sí, se aplica a todos los formularios (T2).
- [x] ¿Cómo se marcan los campos obligatorios? → **Respuesta:** con asterisco y leyenda.
- [x] ¿Dónde se guarda el video y se versiona? Opción propuesta: `docs/evidencias/11-formulario-platos-teclado.webm` versionado, con los resultados intermedios de Playwright (`test-results/`) ignorados. → **Respuesta:** sí, como se propone.
- [x] ¿El login también se hace con el teclado en el video, o se empieza directamente en el formulario con la sesión ya iniciada? → **Respuesta:** el video empieza con el inicio de sesión, hecho con el teclado.

### Decisiones tomadas por el agente

- Número de issue #11 — **Motivo:** es la 11ª entrada de `scripts/issues.json`, con la misma regla que confirmó el usuario para la #2.
- Se mantiene el nombre de rama original — **Motivo:** corresponde a la issue, aunque el alcance se haya ampliado.
- Asterisco con `aria-hidden` y `required` en el control — **Motivo:** el asterisco es una pista visual. El lector de pantalla anuncia "obligatorio" gracias a `required`, así que no lo lee dos veces.
- Validación en el cliente con las mismas reglas que la API, y `novalidate` en los formularios — **Motivo:** WCAG 3.3.1/3.3.3 exige identificar el error y sugerir la corrección. Los mensajes nativos no se pueden estilizar ni asociar con `aria-describedby` de forma consistente, y así los cuatro formularios se comportan igual.
- El email del restaurante sigue siendo obligatorio, aunque la API no lo valide — **Motivo:** la plantilla actual ya lo marca como `required`, y no se cambia el comportamiento.
- Cada componente tiene su propio `validate()` y solo se comparte `focusFirstInvalid` — **Motivo:** las reglas son distintas en cada formulario, y una abstracción genérica de validación sería más de lo que pide la issue.
- El helper de axe es `runAxe()` (`core/a11y/run-axe.ts`) y devuelve las violaciones en lugar de hacer `expect` — **Motivo:** así no depende de los globales de Vitest y no rompe el `ng build`. Se limita a las reglas WCAG A/AA.
- El texto de `.alert-error` pasa de `--red` (4,41:1) a `--red-text` (6:1) — **Motivo:** el mensaje de error general no llegaba al 4,5:1.
- Los tests de cada bloque se escribieron juntos (T3-T5, T6-T10 y T11-T16) y se vio el rojo de cada bloque antes del código — **Motivo:** sin repositorio git no hay commits por tarea, y agruparlos reduce las ejecuciones del build de tests.
- La verificación de foco y contraste en los tests unitarios sigue siendo manual (T2) — **Motivo:** jsdom no calcula estilos reales. El video de T18 sirve además como evidencia visual del foco.
- T18 no forma parte de `npm test` — **Motivo:** necesita la API y el frontend en marcha, la base de datos sembrada y un navegador. Se ejecuta aparte con `npm run e2e:video -w @resttek/web-admin`.
- `@playwright/test` va solo en `web-admin` — **Motivo:** es la única app con tests de frontend. Así se evita añadirla a la raíz o a otros workspaces.
- El nombre del plato lleva una marca de tiempo — **Motivo:** el plato creado se queda en `resttek.db`, y así el recorrido se puede repetir sin choques ni falsos positivos al buscarlo en la lista.
- Se añade el comando `e2e:video` a la lista de comandos de `CLAUDE.md` — **Motivo:** documentar cómo regenerar el video. Es un cambio menor, no previsto en T18.
- Se crea un `.gitignore` (`node_modules`, `*.db`, builds, `.angular`, `.env*`, resultados de Playwright) al inicializar git — **Motivo:** el repositorio no tenía ninguno y había que evitar versionar dependencias, la base de datos y las cachés.
- El recorrido vuelve a comprobar el orden de tabulación con `expect` — **Motivo:** así el video es también un test e2e reproducible y no solo una grabación.
