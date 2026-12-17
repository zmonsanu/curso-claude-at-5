# {{titulo}}

## 1. Metadatos

| Campo         | Valor                                  |
|---------------|----------------------------------------|
| Fecha         | {{yyyy-MM-dd}}                         |
| Tipo          | {{feature | bugfix}}                   |
| Issue         | #{{num_issue}} ({{url_issue}})         |
| Rama git      | `{{nombre_rama}}`                      |
| Archivo       | `plans/{{yyyyMMdd}}-{{nombre_rama}}.md`|
| Aplicaciones  | {{api, web-admin, ...}}                |
| Estado        | Pendiente                              |

## 2. Tarea

{{Descripción clara y breve de lo que hay que hacer: la funcionalidad a implementar o el bug a arreglar.
Para un bug, incluye pasos para reproducirlo, comportamiento actual y comportamiento esperado.}}

## 3. Contexto

{{Estado actual del código relacionado: archivos, capas y funciones implicadas (con rutas), restricciones
del proyecto que aplican (CLAUDE.md, docs) y cualquier antecedente relevante.}}

### Contrato entre aplicaciones

{{Solo si hay varios bloques: endpoints, DTOs y tipos compartidos que cada bloque debe respetar para poder
implementarse en paralelo (método + ruta + cuerpo + respuesta + errores). Si hay un solo bloque: «No aplica».}}

## 4. Alcance

### Incluye

- {{Elemento incluido}}

### No incluye

- {{Elemento explícitamente fuera de alcance}}

## 5. Lista de tareas

> **Metodología TDD.** Cada tarea dura 5-10 minutos y sigue este ciclo:
> 1. **Rojo:** escribe el test y comprueba que falla.
> 2. **Verde:** escribe el código mínimo para que pase.
> 3. **Refactor:** si hace falta, mejora el código con todos los tests en verde.
> 4. **Commit:** un commit por tarea con **test + código** juntos (Conventional Commits), solo con los tests del paquete en verde.
>
> Las tareas se agrupan **por aplicación**. Cada bloque se puede implementar de forma independiente
> (un subagente por bloque, cada uno en su worktree). La rama de la issue es `{{nombre_rama}}`.

### Resumen de bloques

- `{{BLOQUE}}` (`packages/{{paquete}}`): {{tareas}} · Depende de: {{ninguno | bloque}} · Paralelizable: {{sí | no}}

### Bloque {{API}} — `packages/api`

- [ ] **API-T1. {{Título de la tarea}}**
  - Test (`packages/api/src/{{ruta}}.test.ts`): {{casos concretos que deben fallar primero}}
  - Código (`packages/api/src/{{capa}}/{{archivo}}.ts`): {{funciones mínimas para pasar el test}}
  - Commit: `{{tipo}}(api): {{descripción}}`

### Bloque {{ADMIN}} — `packages/web-admin`

- [ ] **ADMIN-T1. {{Título de la tarea}}**
  - Test (`packages/web-admin/src/{{ruta}}.spec.ts`): {{...}}
  - Código (`packages/web-admin/src/{{ruta}}.ts`): {{...}}
  - Commit: `{{tipo}}(web-admin): {{descripción}}`

### Bloque INTEGRACIÓN (tras unir los bloques)

- [ ] **INT-T1. {{Título: documentación, e2e, verificación cruzada}}**
  - Test: {{...o justificación si no aplica}}
  - Código: {{...}}
  - Commit: `{{tipo}}({{ámbito}}): {{descripción}}`

## 6. Criterios de aceptación

- [ ] {{Criterio verificable 1 (indica el bloque)}}
- [ ] {{Criterio verificable 2}}
- [ ] Hay un commit por tarea con su test y su código, y los tests del paquete pasan en cada commit.
- [ ] `npm test` pasa en la rama de integración.

## 7. Dudas y decisiones

### Dudas para el usuario

> Preguntas que el usuario debe responder antes (o durante) la implementación.

- [ ] {{Pregunta 1}} → **Respuesta:** _pendiente_

### Decisiones tomadas por el agente

> Decisiones que el agente ha tomado por su cuenta; el usuario puede revocarlas.

- {{Decisión}} — **Motivo:** {{por qué}}
