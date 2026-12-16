# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Resttek: plataforma de gestión de restaurantes. Monorepo con **npm workspaces** (`packages/*`): una API Express + TypeScript (`api`), tres apps Angular 21 (`web-admin`, `web-empleados`, `web-clientes`) y una librería compartida (`web-shared`). Documentación detallada en `docs/` (arquitectura y dominio, en español).

## Comandos

Todo se ejecuta desde la raíz (Node 22+, npm 10+):

```bash
npm install            # instala todos los workspaces
npm run seed           # puebla SQLite con datos de prueba (idempotente, INSERT OR IGNORE)
npm run dev:api        # API en :3000 (tsx watch)
npm run dev:admin      # :4200
npm run dev:empleados  # :4201
npm run dev:clientes   # :4202
npm test               # tests de la API y de web-admin
npm run e2e:video -w @resttek/web-admin  # e2e Playwright: graba el uso por teclado del formulario de platos en docs/evidencias/ (requiere seed)
```

Tests de la API (desde `packages/api`):

```bash
npm run test:watch
npx vitest run src/services/ingredient.service.test.ts   # un archivo
npx vitest run -t "nombre del test"                      # un test por nombre
```

- No hay lint configurado. Solo `web-admin` tiene tests de frontend (`npm test -w @resttek/web-admin`, `ng test` con Vitest 4 y jsdom, specs `*.spec.ts`, comprobación de accesibilidad con `axe-core` vía `core/a11y/run-axe.ts`); el resto de frontends solo tienen `ng build` (`npm run build -w @resttek/web-admin`).
- Credenciales de prueba tras el seed: la contraseña de cada usuario es su propio email (p. ej. `admin@resttek.com`). Lista completa en `README.md`.
- Los frontends hacen proxy de `/api` a `localhost:3000` (`proxy.conf.json`). Los cambios en `web-shared` requieren reiniciar el dev server del frontend.

## Arquitectura de la API (`packages/api/src`)

Conviven **dos estilos** a propósito; sigue el del módulo que toques:

1. **Capas planas** (restaurant, dish, ingredient, order): `routes/ → controllers/ → services/ → repositories/ → config/database.ts`, con entidades en `models/`. El cableado de dependencias (`new SqliteXRepository(dbConfig)` → `new XService(repo)` → `new XController(service)`) se hace **a mano dentro de cada archivo `*.routes.ts`**, no hay contenedor de DI.
2. **Hexagonal/DDD** (solo `employee`): `contexts/employee/{domain,application,infrastructure}` con casos de uso e interfaces `I*` en dominio; el cableado está en `infrastructure/http/dependencies.ts`. Código común en `contexts/shared` (middlewares `authenticate`/`authorize`, `errorHandler`, value objects).

Piezas transversales:
- `app.ts` monta todas las rutas bajo `/api/v1/...` (las públicas bajo `/api/v1/public/...`) y registra `errorHandler` al final. `server.ts` hace `await dbConfig.initialize()` antes de `listen`.
- **Base de datos**: SQLite (`sqlite3`) envuelto en la clase `Database` (`dbConfig` singleton) con `run/get/all`. No hay migraciones versionadas: el esquema completo vive en `runInitialMigrations()` de `config/database.ts` como `CREATE TABLE IF NOT EXISTS`. Un cambio de esquema en una tabla existente no se aplica sobre un `resttek.db` ya creado. Con `NODE_ENV=test` usa `:memory:`.
- **Errores**: todos extienden `AppError` y se centralizan en `errors/DomainErrors.ts`; los controllers hacen `try/catch → next(error)` y el `errorHandler` los traduce a HTTP.
- **Auth**: JWT + bcrypt. Las rutas se protegen con `authenticate, authorize([roles])`. Roles usados: `admin`, `manager`, `cocinero`, camarero.
- **Aliases de import** (`tsconfig.json`, resueltos en vitest con `vite-tsconfig-paths`): `@routes`, `@controllers`, `@services`, `@repositories`, `@models`, `@errors`, `@config`, `@shared`, `@employee`, `@scripts`. Un módulo nuevo en `contexts/` requiere añadir su alias. Los imports relativos y de alias llevan extensión `.js` (`module: nodenext`).
- Los repositorios mapean `snake_case` de SQL a camelCase con `AS` en el SELECT. Los mocks para tests viven en `repositories/mocks/` y `contexts/employee/application/mocks/`.
- Tests junto al código (`*.test.ts`).

Estilo: 4 espacios, sin punto y coma, comillas simples; TypeScript estricto (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, usa `import type`).

## Arquitectura de los frontends

- Angular 21, componentes standalone y signals. Organización por feature; en `web-admin` y `web-empleados` cada feature tiene `models/ pages/ services/ store/` y un `<feature>.routes.ts`; `web-clientes` centraliza modelos y servicios en `core/` y los componentes en `features/`.
- `web-shared` (`@resttek/web-shared`, consumido desde `src/index.ts` sin build) aporta auth (service, store, guard), interceptors (`auth`, `error`), componentes login/register, tokens y estilos base. Los frontends no dependen entre sí.
- Cada app tiene su `environments/environment.ts`.
- Los formularios de `web-admin` siguen WCAG 2.2 AA; sus convenciones están en `docs/arquitectura/arquitectura-frontend.md` (sección «Accesibilidad en formularios»).
