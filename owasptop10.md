# Auditoría OWASP Top 10 (2021) de `packages/api`

Auditoría estática (solo lectura) del código de `packages/api/src`, repartida entre dos subagentes:

- Agente 1: A01, A02, A03, A04, A10.
- Agente 2: A05, A06, A07, A08, A09 (incluye `npm audit`).

Los hallazgos duplicados entre agentes se han fusionado. Rutas relativas a `packages/api/src`. Orden: de más a menos crítico.

## Resumen

| # | Severidad | Categoría | Hallazgo |
|---|-----------|-----------|----------|
| 1 | Crítica | A02 / A07 | Secreto JWT hardcodeado como fallback |
| 2 | Crítica | A01 | Pedidos sin autorización por rol ni propiedad (IDOR) |
| 3 | Alta | A01 | Sin aislamiento entre restaurantes (multi-tenant) |
| 4 | Alta | A04 / A01 | Creación de pedidos sin validación (DoS, precios, platos) |
| 5 | Alta | A07 / A04 | Sin rate limiting ni protección contra fuerza bruta |
| 6 | Alta | A06 | Dependencias con vulnerabilidades conocidas |
| 7 | Alta | A09 | Sin logging de seguridad ni auditoría |
| 8 | Media | A05 | CORS abierto y sin cabeceras de seguridad |
| 9 | Media | A07 | Sin política de contraseñas ni validación de entrada |
| 10 | Media | A07 | JWT sin algoritmo fijado, revocación ni validación en BD |
| 11 | Media | A07 | Enumeración de usuarios (registro y timing en login) |
| 12 | Media | A01 | Datos completos de restaurante expuestos públicamente |
| 13 | Media | A04 / A05 | Errores de pedidos filtran mensajes internos |
| 14 | Media | A05 | Configuración por defecto de Express (límites, 404, JSON inválido) |
| 15 | Media | A08 | Entradas del cliente sin validación de esquema |
| 16 | Baja | A04 | Paginación de empleados sin tope |
| 17 | Baja | A04 | `createEmployee` sin validar el restaurante |
| 18 | Baja | A05 | Seed con contraseñas predecibles y sin guarda de entorno |

---

## 1. Crítica — Secreto JWT hardcodeado (A02 / A07)

- **Archivos:** `contexts/shared/infrastructure/http/middlewares.ts:4`, `contexts/employee/infrastructure/BcryptAuthService.ts:5`.
- **Descripción:** `process.env.JWT_SECRET || 'super-secret-resttek-key'`. No hay `dotenv/config` ni comprobación de arranque. Si falta la variable, el secreto es público (está en el repositorio). Además está duplicado en dos archivos.
- **Explotación:** el atacante firma un JWT `{id, role:'admin'}` con ese secreto y obtiene control total de la API.
- **Arreglo:** leer el secreto una sola vez en `config`, fallar al arrancar si falta o es corto (excepto con `NODE_ENV=test`) y quitar el valor por defecto.

## 2. Crítica — `/api/v1/orders` sin autorización por rol ni propiedad (A01)

- **Archivos:** `routes/order.routes.ts:14-18`, `controllers/order.controller.ts:28-41, 57-68, 70-85`, `services/order.service.ts:57-84`.
- **Descripción:** las rutas solo usan `authenticate`, nunca `authorize`. Nada comprueba que el pedido sea del usuario o de su restaurante (`user.restaurantId` no se usa).
- **Explotación:** un `cliente` (registro público) puede:
  - leer cualquier pedido con `GET /orders/:id`;
  - ver los pedidos activos de cualquier restaurante con `GET /orders/active?restaurantId=…`;
  - cambiar el estado de cualquier plato con `PATCH /orders/:orderId/items/:itemId/status` (función de cocina/camarero).
- **Arreglo:** `authorize([...roles de empleado])` en `active` y `updateItemStatus`. Verificar `order.clientId === user.id` o `order.restaurantId === user.restaurantId`. En `active`, forzar `restaurantId` del usuario salvo admin.

## 3. Alta — Sin aislamiento entre restaurantes en dishes e ingredients (A01)

- **Archivos:** `routes/dish.routes.ts:14-18`, `routes/ingredient.routes.ts:14-18`, `controllers/dish.controller.ts:47-70`, `services/dish.service.ts:48-78`, `services/ingredient.service.ts:39-65`, `contexts/employee/infrastructure/http/restaurant-employee.routes.ts:7`, `routes/restaurant.routes.ts:15-16`.
- **Descripción:** `authorize` solo comprueba el rol, nunca que `req.user.restaurantId` coincida con `:restaurantId`. En `update`/`delete`/`getById` el `:id` se busca sin verificar que pertenezca al restaurante de la ruta. `GET /restaurants` y `GET /restaurants/:id` solo exigen `authenticate`.
- **Explotación:** un `manager` del restaurante A hace `PUT`/`DELETE /restaurants/B/dishes/<id>` o `POST /restaurants/B/dishes`. Un `cliente` autenticado lista todos los restaurantes con email, teléfono y propietario. Un camarero o cocinero de otro restaurante ve platos no disponibles.
- **Arreglo:** middleware `authorizeRestaurant` que compare `req.user.restaurantId` con `req.params.restaurantId` (excepción para admin global) y consultas `WHERE id = ? AND restaurant_id = ?`.

## 4. Alta — Creación de pedidos sin validación (A04 / A01)

- **Archivos:** `controllers/order.controller.ts:9-17`, `services/order.service.ts:21-51`, `repositories/order.repository.ts:44-56`.
- **Descripción:** `items`, `quantity`, `dishId`, `restaurantId` y `tableId` vienen del body sin validar. No se comprueba que el plato exista ni que pertenezca al restaurante. `quantity` no se valida ni se acota y se crea una fila por unidad (`for (i<quantity)`).
- **Explotación:** `quantity: 1e9` bloquea el event loop y llena la BD (DoS). `quantity` negativo o decimal genera pedidos vacíos. Se pueden crear pedidos con platos de otro restaurante. `items` ausente produce un TypeError devuelto como 400 con el mensaje interno.
- **Arreglo:** validar con esquema (zod o similar): `quantity` entero 1..N, `items` array no vacío con tope, existencia y pertenencia del plato. Rechazar `clientId` nulo en pedidos de cliente.

## 5. Alta — Sin rate limiting ni protección contra fuerza bruta (A07 / A04)

- **Archivos:** `app.ts:16-17`, `contexts/employee/infrastructure/http/auth.routes.ts:6-7`.
- **Descripción:** `/api/v1/auth/login` y `/register` no tienen límite de intentos, bloqueo de cuenta ni captcha.
- **Explotación:** intentos ilimitados contra el login. Las contraseñas del seed son el propio email (`scripts/seed.ts`), p. ej. `admin@resttek.com`. Registro masivo de cuentas.
- **Arreglo:** `express-rate-limit` en `/auth`, bloqueo progresivo y no sembrar contraseñas predecibles fuera de desarrollo.

## 6. Alta — Dependencias con vulnerabilidades conocidas (A06)

Resultado de `npm audit --omit=dev` (monorepo):

- **proxy-addr 1.1.0–2.0.7, Crítica** (GHSA-jqcg-44mw-7w3h): spoofing de IP, transitiva de Express 5.2.1. Solo explotable si se activa `trust proxy` (hoy no).
- **body-parser 2.0.0–2.3.0, Alta** (GHSA-v422-hmwv-36x6, GHSA-27r3-jxmh-p828): DoS. Lo usa `express.json()` en `app.ts:17`, afecta directamente a la API.
- **qs <=6.16.0, Media:** varios DoS, transitiva de Express.
- **tar <=8.0.1 (Crítica), @tootallnate/once, brace-expansion:** cadena de build de `sqlite3` (node-gyp). Riesgo de instalación, no de ejecución.
- **@angular/common, @angular/compiler, @babel/core (Alta):** pertenecen a los frontends, fuera del alcance de la API.

**Arreglo:** `npm audit fix` (hay arreglo para express, body-parser, qs y proxy-addr), fijar el lockfile y añadir `npm audit` a la CI.

## 7. Alta — Sin logging de seguridad ni auditoría (A09)

- **Archivos:** `contexts/shared/infrastructure/http/errorHandler.ts:15-33`, `app.ts`, `server.ts`.
- **Descripción:** solo hay `console.log` de arranque. No se registran peticiones, logins (fallidos o exitosos), 401/403 ni altas de empleados o cambios de rol. `errorHandler.ts:32` devuelve 500 sin registrar el error.
- **Impacto:** una fuerza bruta (hallazgo 5) o una escalada pasan sin rastro ni alertas.
- **Arreglo:** logger estructurado (pino/winston) con id de petición, log de eventos de autenticación y autorización sin datos sensibles, y registrar el error en el `errorHandler`.

## 8. Media — CORS abierto y sin cabeceras de seguridad (A05 / A01)

- **Archivo:** `app.ts:16`.
- **Descripción:** `cors()` sin opciones permite cualquier origen. No hay `helmet` (faltan CSP, HSTS, X-Content-Type-Options) y Express envía `X-Powered-By`. Sin cookies el impacto es menor, pero es relevante si los frontends guardan el token en localStorage.
- **Arreglo:** lista blanca de orígenes por variable de entorno (4200, 4201, 4202), `helmet()` y `app.disable('x-powered-by')`.

## 9. Media — Sin política de contraseñas ni validación de entrada (A07)

- **Archivos:** `contexts/employee/application/RegisterClientUseCase.ts:38`, `CreateEmployeeUseCase.ts:28`, `AuthController.ts:13-32`.
- **Descripción:** se acepta una contraseña de 1 carácter y no hay máximo (bcrypt trunca a 72 bytes). Una contraseña ausente lanza una excepción de bcrypt que acaba en 500.
- **Arreglo:** validar con esquema: string, mínimo 12 y máximo 72 caracteres.

## 10. Media — JWT sin algoritmo fijado, revocación ni validación en BD (A07 / A02)

- **Archivos:** `BcryptAuthService.ts:18`, `middlewares.ts:25-26`.
- **Descripción:** `jwt.verify` y `sign` no fijan `algorithms` (HS256), ni `issuer`/`audience`. El token dura 8 h, sin logout, revocación ni refresh. Rol y `restaurantId` se toman del token sin consultar la BD. `req.user` es `any`.
- **Explotación:** un empleado despedido o degradado conserva acceso hasta 8 h.
- **Arreglo:** fijar `algorithms: ['HS256']`, acortar la vida del token con refresh y revalidar el usuario en BD en operaciones sensibles.

## 11. Media — Enumeración de usuarios (A07 / A04)

- **Archivos:** `RegisterClientUseCase.ts:33-36`, `LoginUseCase.ts:31-38`.
- **Descripción:** el registro devuelve un 400 `DuplicatedEmailError` específico. En el login, bcrypt solo se ejecuta si el usuario existe, lo que permite enumerar por diferencia de tiempo (el mensaje de error sí es genérico).
- **Arreglo:** hash ficticio cuando el usuario no existe y respuesta genérica en el registro.

## 12. Media — Datos completos de restaurante expuestos sin autenticación (A01)

- **Archivos:** `routes/restaurant.public.routes.ts:14`, `controllers/restaurant.controller.ts:89`.
- **Descripción:** `GET /public/restaurants/:id` devuelve email, teléfono y nombre/apellido del propietario sin autenticación.
- **Arreglo:** devolver solo los campos públicos (DTO específico).

## 13. Media — Errores de pedidos filtran mensajes internos (A04 / A05)

- **Archivos:** `controllers/order.controller.ts:20-21, 79-80`.
- **Descripción:** `res.status(400).json({ error: error.message })` expone el mensaje de cualquier Error (p. ej. «Cannot read properties of undefined»). `OrderNotFoundError` en `updateItemStatus` responde 400 en vez de 404.
- **Arreglo:** usar `next(error)` y el `errorHandler` central.

## 14. Media — Configuración por defecto de Express (A05)

- **Archivos:** `app.ts`, `server.ts:4`, `config/database.ts:14-20`.
- **Descripción:** `express.json()` sin `limit` explícito, sin manejador 404 y sin tratamiento de `SyntaxError` del parser (un JSON inválido puede acabar en 500). `resttek.db` no está versionado (verificado) pero reside junto al código y sin cifrado.
- **Arreglo:** `express.json({ limit: '100kb' })`, manejador 404 y manejo del `SyntaxError` como 400.

## 15. Media — Entradas del cliente sin validación de esquema (A08)

- **Archivos:** `contexts/employee/infrastructure/http/EmployeeController.ts:97-105`, `CreateEmployeeUseCase.ts`.
- **Descripción:** rol y `restaurantId` llegan tal cual del body. La entidad `Role` valida el valor, pero ninguna entrada tiene validación de esquema. La creación está limitada a `admin`, por lo que la gravedad es limitada. El registro público fija `role: 'cliente'` (sin mass assignment).
- **Arreglo:** validación de esquema en todos los endpoints. No hay CI/CD ni verificación de integridad de dependencias (ver hallazgo 6).

## 16. Baja — Paginación de empleados sin tope (A04)

- **Archivo:** `contexts/employee/infrastructure/http/EmployeeController.ts:38-40`.
- **Descripción:** `limit` y `offset` salen de `parseInt` sin máximo ni mínimo. `limit=-1` en SQLite significa «sin límite». Solo accede un admin.
- **Arreglo:** acotar `limit` a 1..100 y `offset >= 0`.

## 17. Baja — `createEmployee` sin validar el restaurante (A04)

- **Archivos:** `contexts/employee/application/CreateEmployeeUseCase.ts:22-42`, `EmployeeController.ts:14-22`.
- **Descripción:** no se valida que `restaurantId` exista (solo la FK, si la hay) ni la política de contraseña. Crear otro `admin` es intencionado.
- **Arreglo:** validar entradas y existencia del restaurante.

## 18. Baja — Seed con contraseñas predecibles y sin guarda de entorno (A05 / A07)

- **Archivos:** `scripts/seed.ts` (contraseña = email; impresión de credenciales).
- **Descripción:** el seed imprime `email / contraseña` y se ejecuta sin distinguir el entorno. Si se ejecuta en un entorno expuesto, hay credenciales admin triviales.
- **Arreglo:** bloquear con `NODE_ENV=production` o generar contraseñas aleatorias.

---

## Categorías sin hallazgos

- **A03 Injection:** sin SQL injection. Todos los repositorios usan placeholders `?`. La query dinámica de `findAll` de empleados solo concatena literales fijos. No hay `exec`, `eval` ni `child_process`. Nota: los textos libres (name, notes, description) y `logoUrl` se guardan sin sanear; el riesgo de XSS depende de cómo los renderice el frontend (fuera de alcance).
- **A10 SSRF:** la API no realiza peticiones salientes (`fetch`, `axios`, `http.request`).
- **A02 (aparte del hallazgo 1):** contraseñas con bcrypt (10 rondas), `passwordHash` nunca expuesto, IDs con `randomUUID`.

## Aspectos correctos verificados

- El registro público fija `role: 'cliente'`, sin mass assignment de rol.
- Las rutas `/employees` y `/restaurants/:id/employees` están protegidas con `authorize(['admin'])`.
- El login devuelve un mensaje genérico para usuario o contraseña incorrectos.
- El `errorHandler` devuelve un mensaje genérico en los 500.
- `resttek.db` está en `.gitignore`.

## Limitaciones

Análisis estático, sin pruebas dinámicas de explotación. No se revisaron los frontends (algunas vulnerabilidades de Angular aparecen en `npm audit` pero quedan fuera del alcance).
