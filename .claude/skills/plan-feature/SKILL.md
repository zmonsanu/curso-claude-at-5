---
name: plan-feature
description: Genera un plan de implementación (en Markdown, dentro de la carpeta plans/) para una nueva funcionalidad o para arreglar un bug. Úsala cuando el usuario pida planificar, diseñar o preparar el trabajo antes de implementarlo.
argument-hint: <num_issue> <descripción de la funcionalidad o bug>
---

# plan-feature

Genera un plan de implementación a partir de la plantilla `assets/template.md` (junto a este archivo) y lo guarda en `plans/` en la raíz del proyecto. **No implementes nada**: esta skill solo produce el plan.

Entrada del usuario: $ARGUMENTS

## Pasos

1. **Datos de entrada.** Identifica el número de issue y la descripción. Si falta el número de issue o la descripción es ambigua, pregúntalo al usuario antes de continuar. Determina si es `feature` o `bugfix`.
2. **Explora el proyecto** (solo lectura): lee `CLAUDE.md`, la documentación en `docs/` que aplique (por ejemplo `docs/api/api-pagination.md` si hay paginación) y el código relacionado (`routes`, `controllers`, `services`, `repositories`, `models`, `middlewares`, `db.js`, `tests`). Para un bug, intenta localizar la causa.
3. **Calcula el nombre:**
   - Nombre de rama: `<num_issue>-<breve_descripcion>` en minúsculas, kebab-case, sin tildes ni caracteres especiales, máx. ~50 caracteres. Ejemplo: `42-paginacion-vendehumos`.
   - Nombre del archivo: `<yyyyMMdd>-<num_issue>-<breve_descripcion>.md` con la fecha de hoy. Ejemplo: `20261215-42-paginacion-vendehumos.md`.
   - El nombre de rama (**sin la fecha**) debe aparecer en la sección de metadatos del plan como la rama de git a usar.
4. **Rellena la plantilla** `assets/template.md` respetando todas sus secciones y su orden: metadatos, tarea, contexto, alcance, lista de tareas, criterios de aceptación y dudas/decisiones. No elimines secciones; si una no aplica, indícalo.
5. **Guarda** el plan en `plans/<yyyyMMdd>-<num_issue>-<breve_descripcion>.md` (crea la carpeta `plans/` si no existe). No sobrescribas un plan existente sin avisar al usuario.
6. **Resume** al usuario la ruta del plan, la rama sugerida y las dudas que debe responder.
7. **Avisa por Slack** al canal `curso-cc5` de que el plan está listo (ver sección siguiente).

## Aviso en Slack

Cuando el plan esté guardado, envía un mensaje breve al canal `curso-cc5`. Ejecuta:

```bash
node .claude/scripts/slack_notify.js curso-cc5 "<mensaje>"
```

- El mensaje, en español, debe incluir: que el plan está terminado, el issue y su descripción breve, la ruta del plan, la rama sugerida y el número de dudas pendientes. Ejemplo: `:memo: Plan listo para el issue #42 (paginación de vendehumos): plans/20261215-42-paginacion-vendehumos.md · rama 42-paginacion-vendehumos · 2 dudas pendientes`.
- El script toma el token de `SLACK_BOT_TOKEN` o, si no está, del fichero `.env` (ver `.env.example`). **No muestres ni copies nunca el token.**
- Si el aviso falla, no repitas el plan ni bloquees: informa al usuario del error en el resumen.

## Reglas de contenido

- **Tareas (TDD):** la implementación sigue TDD. Cada tarea es un checkbox `- [ ]` numerado (`T1`, `T2`...) que se hace en **5-10 minutos** (divide las grandes) y tiene **siempre** tres subapartados:
  - **Test:** archivo de test y casos concretos que se escriben primero y deben fallar (rojo). Sigue el estilo de `tests/`.
  - **Código:** archivo, capa y funciones mínimas para que el test pase (verde).
  - **Commit:** mensaje en formato Conventional Commits (`tipo(ámbito): descripción` en español). Hay **un commit por tarea** con su test y su código juntos, y solo se hace con `npm test` en verde.
  - No hagas tareas de "solo tests" ni de "solo código". Las únicas excepciones son las tareas sin código que probar (por ejemplo documentación), y hay que justificarlas en la propia tarea.
  - Instalar una dependencia va dentro de la primera tarea que la usa, no en una tarea aparte. Crear la rama es un paso previo, no una tarea.
  - Ordena las tareas de abajo arriba (configuración → BD → models → services → repositories → controllers/middlewares/routes → integración en `index.js` → documentación). Respeta las convenciones de `CLAUDE.md` (snake_case, sin `;`, comillas simples, `const`, Express 3, `node:sqlite` sin ORM, el 404 al final).
  - Si la tarea cambia el comportamiento de endpoints que ya existen, incluye en ella la actualización de sus tests.
- **Criterios de aceptación:** checkboxes `- [ ]`, verificables y concretos (incluye casos de error y que los tests pasan).
- **Dudas y decisiones:** lista las preguntas que solo el usuario puede resolver (checkbox + `Respuesta: pendiente`) y, aparte, las decisiones que tomas por tu cuenta con su motivo. No dejes esta sección vacía sin justificarlo.
- Escribe el plan en español, de forma concisa y sin inventar información que no hayas verificado en el código.
- Deja las casillas sin marcar: se irán marcando durante la implementación y verificación.
