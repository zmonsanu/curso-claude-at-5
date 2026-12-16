# {{titulo}}

## 1. Metadatos

| Campo         | Valor                                  |
|---------------|----------------------------------------|
| Fecha         | {{yyyy-MM-dd}}                         |
| Tipo          | {{feature | bugfix}}                   |
| Issue         | #{{num_issue}}                         |
| Rama git      | `{{nombre_rama}}`                      |
| Archivo       | `plans/{{yyyyMMdd}}-{{nombre_rama}}.md`|
| Estado        | Pendiente                              |

## 2. Tarea

{{Descripción clara y breve de lo que hay que hacer: la funcionalidad a implementar o el bug a arreglar.
Para un bug, incluye pasos para reproducirlo, comportamiento actual y comportamiento esperado.}}

## 3. Contexto

{{Estado actual del código relacionado: archivos, capas y funciones implicadas (con rutas), restricciones
del proyecto que aplican (CLAUDE.md, docs) y cualquier antecedente relevante.}}

## 4. Alcance

### Incluye

- {{Elemento incluido}}

### No incluye

- {{Elemento explícitamente fuera de alcance}}

## 5. Lista de tareas

> **Metodología TDD.** Cada tarea dura 5-10 minutos y sigue este ciclo:
> 1. **Rojo:** escribe el test y comprueba que falla (`npm test`).
> 2. **Verde:** escribe el código mínimo para que pase.
> 3. **Refactor:** si hace falta, mejora el código con todos los tests en verde.
> 4. **Commit:** un commit por tarea con **test + código** juntos (Conventional Commits). Solo se hace con `npm test` en verde.
>
> Antes de empezar, crea la rama `{{nombre_rama}}` desde `main`.

- [ ] **T1. {{Título de la tarea}}**
  - Test (`tests/{{archivo}}.test.js`): {{casos concretos que deben fallar primero}}
  - Código (`{{capa}}/{{archivo}}.js`): {{funciones mínimas para pasar el test}}
  - Commit: `{{tipo}}({{ámbito}}): {{descripción}}`

- [ ] **T2. {{Título de la tarea}}**
  - Test (`tests/{{archivo}}.test.js`): {{...}}
  - Código (`{{capa}}/{{archivo}}.js`): {{...}}
  - Commit: `{{tipo}}({{ámbito}}): {{descripción}}`

## 6. Criterios de aceptación

- [ ] {{Criterio verificable 1}}
- [ ] {{Criterio verificable 2}}
- [ ] Hay un commit por tarea con su test y su código, y `npm test` pasa en cada commit.

## 7. Dudas y decisiones

### Dudas para el usuario

> Preguntas que el usuario debe responder antes (o durante) la implementación.

- [ ] {{Pregunta 1}} → **Respuesta:** _pendiente_

### Decisiones tomadas por el agente

> Decisiones que el agente ha tomado por su cuenta; el usuario puede revocarlas.

- {{Decisión}} — **Motivo:** {{por qué}}
