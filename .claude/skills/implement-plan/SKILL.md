---
name: implement-plan
description: Implementa un plan de plans/ (generado con plan-feature) tarea a tarea con TDD estricto, en una rama nueva sacada de development, haciendo un commit por tarea y validando después los criterios de aceptación. Úsala solo cuando el usuario la invoque pasándole el plan a implementar.
argument-hint: <ruta del plan, ej. plans/20261215-12-auth-jwt-registro-usuarios.md>
disable-model-invocation: true
---

# implement-plan

Implementa el plan indicado por el usuario. Plan recibido: $ARGUMENTS

## 0. Condición de arranque (obligatoria)

- **No toques nada** (ni ramas, ni archivos, ni commits) hasta que el usuario te haya pasado el plan a implementar.
- Si `$ARGUMENTS` está vacío o no apunta a un archivo existente, **detente** y pregunta al usuario qué plan quiere implementar (puedes listar los de `plans/`). No continúes hasta que lo indique.
- Lee el plan completo y `CLAUDE.md` (y la documentación de `docs/` que aplique, por ejemplo `docs/api/api-pagination.md` si hay paginación).
- Si el plan tiene **dudas para el usuario** con `Respuesta: pendiente` que bloquean la implementación, pregúntalas antes de empezar. Si no bloquean, sigue y anótalo en el resumen final.

## 1. Preparar la rama

1. Comprueba con `git status --short` que el árbol de trabajo está limpio. Si hay cambios ajenos al plan, **detente** y avisa al usuario (no los descartes ni los incluyas en tus commits).
2. Obtén el nombre de la rama del campo **Rama git** de los metadatos del plan. Si no aparece, pregunta al usuario.
3. Asegura que existe `development`:
   - Si existe (`git rev-parse --verify development`), úsala.
   - Si no existe, créala desde `main` o, si no existe `main`, desde `master` (`git branch development <base>`). Si no existe ninguna de las dos, detente y avisa.
4. Crea la rama del plan desde `development` y cámbiate a ella: `git checkout -b <rama> development`. Si la rama ya existe, avisa al usuario y pregunta si quiere continuar en ella (por ejemplo, para retomar un plan a medias) en lugar de recrearla.
5. El plan debe estar disponible en la nueva rama. Si el archivo del plan no está versionado, se incluirá en el primer commit.
6. Actualiza el campo **Estado** de los metadatos del plan a `En curso`.

## 2. Implementar las tareas (una a una, TDD estricto)

Recorre la **Lista de tareas** del plan en orden, saltando las ya marcadas `- [x]`. Para **cada** tarea:

1. **Red:** escribe primero el test (o tests) que describe el comportamiento de la tarea, en `tests/` siguiendo el estilo existente. Ejecuta `npm test` y **comprueba que falla por el motivo esperado** (no por un error de sintaxis o de import mal escrito). No escribas código de producción antes de ver el test en rojo.
2. **Green:** escribe el código **mínimo** para que el test pase. Ejecuta `npm test` y comprueba que pasa **toda** la suite, no solo el test nuevo.
3. **Refactor:** limpia el código si hace falta manteniendo los tests en verde.
4. **Marca** la tarea en el plan: `- [ ]` → `- [x]`.
5. **Commit** con el test, el código y el plan (ver sección 3).

Notas:

- Si una tarea no admite un test propio (por ejemplo, añadir una dependencia o una configuración), dilo explícitamente y verifícala de otra forma (por ejemplo, que la suite sigue pasando). Si la tarea del plan es solo "escribir tests" de algo ya hecho, el ciclo es: test → verificar que pasa → comprobar que fallaría rompiendo temporalmente el código.
- Respeta la arquitectura por capas (routes, controllers, services, repositories, models, middlewares) y las convenciones de `CLAUDE.md`: snake_case, sin `;`, comillas simples, `const`, Express 3, `node:sqlite` sin ORM, el 404 como último `app.use`.
- No amplíes el alcance: implementa solo lo que dice el plan. Si descubres algo necesario que no está en el plan, añádelo como tarea nueva en la lista (y en **Decisiones tomadas por el agente** con su motivo) en lugar de hacerlo a escondidas.
- Si te bloqueas (un test que no consigues poner en verde, una ambigüedad que cambia el diseño), detente y pregunta al usuario en lugar de forzar una solución.

## 3. Commits

Un commit por tarea, que incluya **el test, el código y el plan actualizado**.

- Sigue las reglas del slash command `commit` (`.claude/commands/commit.md`): Conventional Commits, descripción en español, minúscula, sin punto final, ≤ 72 caracteres, ámbito según el módulo, y el pie `Co-Authored-By` que indica ese comando.
- **Excepción:** dentro de esta skill **no preguntes al usuario** por el mensaje de cada commit (ignora el paso de confirmación con `AskUserQuestion` de ese comando) para no bloquear el desarrollo. Elige tú el mensaje y haz el commit directamente.
- Haz `git add` solo de los archivos de la tarea (nunca `git add -A` a ciegas). No añadas `vendehumos.db`, `.env` ni credenciales.
- No hagas `git push`, ni `--amend`, ni `--no-verify`.

## 4. Criterios de aceptación

Cuando todas las tareas estén marcadas:

1. Ejecuta la suite completa (`npm test`).
2. Recorre la sección **Criterios de aceptación** del plan y valida cada criterio con evidencia real: tests, ejecución de la API (`npm start` + peticiones con `curl`/`fetch`) o inspección del código. Detén al final cualquier servidor que hayas arrancado.
3. Marca `- [x]` cada criterio **solo cuando lo hayas validado**. Si alguno no se cumple, corrígelo (con TDD, como una tarea más) o, si no es posible, déjalo sin marcar y explica el motivo en el plan.
4. Actualiza el campo **Estado** del plan a `Implementado` (o `Implementado parcialmente` si queda algún criterio sin cumplir).
5. Haz un commit final con el plan actualizado (por ejemplo `docs(plans): validar criterios de aceptación de <rama>`), sin preguntar al usuario.

## 5. Resumen final

Termina con un **resumen breve** para el usuario:

- Rama creada y rama base.
- Tareas completadas y número de commits (`git log --oneline development..HEAD`).
- Criterios de aceptación validados y los que hayan quedado pendientes, con el motivo.
- Dudas del plan que siguen pendientes o decisiones que hayas tomado por tu cuenta.
- Resultado del aviso en Slack (sección 6).

## 6. Aviso en Slack

Al terminar la implementación (después del commit final), envía un mensaje breve al canal `curso-cc5`. Ejecuta:

```bash
node .claude/scripts/slack_notify.js curso-cc5 "<mensaje>"
```

- El mensaje, en español, debe incluir: que la implementación ha terminado, el plan, la rama, el **Estado** final (`Implementado` o `Implementado parcialmente`), las tareas completadas, el número de commits y, si los hay, los criterios pendientes. Ejemplo: `:white_check_mark: Implementación terminada: plans/20261215-42-paginacion-vendehumos.md · rama 42-paginacion-vendehumos · Implementado · 6/6 tareas, 7 commits`.
- Si te detienes sin terminar porque te has bloqueado o tienes que preguntar algo al usuario, **no** avises de que ha terminado.
- El script toma el token de `SLACK_BOT_TOKEN` o, si no está, del fichero `.env` (ver `.env.example`). **No muestres ni copies nunca el token.**
- Si el aviso falla, no deshagas nada: informa al usuario del error en el resumen.
