---
description: Crea un commit siguiendo la especificación de Conventional Commits
argument-hint: [contexto opcional, ej. "fix del filtro de categoria"]
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*), Bash(git rev-parse:*), Bash(echo:*)
---

# Commit con Conventional Commits

Contexto adicional del usuario (puede estar vacío): $ARGUMENTS

## Estado actual del repositorio

- Estado: !`git status --short 2>/dev/null || echo "el repositorio no está inicializado"`
- Cambios en staging: !`git diff --cached 2>/dev/null || echo "el repositorio no está inicializado"`
- Cambios sin stage: !`git diff 2>/dev/null || echo "el repositorio no está inicializado"`
- Últimos commits (para seguir el estilo): !`git log --oneline -10 2>/dev/null || echo "el repositorio no está inicializado"`

> Si alguna de las líneas anteriores dice "el repositorio no está inicializado", el comando git correspondiente falló. No inventes cambios ni commits: decide tú qué hacer (por ejemplo, comprobar con `git rev-parse --is-inside-work-tree`, avisar al usuario y proponer `git init`, o detenerte).

## Tarea

Crea **un commit** con los cambios actuales siguiendo la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/).

### Formato

```
<tipo>[ámbito opcional][!]: <descripción>

[cuerpo opcional]

[pie(s) opcional(es)]
```

### Tipos permitidos

| Tipo       | Cuándo usarlo                                                  |
|------------|----------------------------------------------------------------|
| `feat`     | Nueva funcionalidad                                            |
| `fix`      | Corrección de un bug                                           |
| `docs`     | Solo documentación                                             |
| `style`    | Formato (espacios, comillas, etc.) sin cambio de lógica        |
| `refactor` | Cambio de código que no corrige un bug ni añade funcionalidad  |
| `perf`     | Mejora de rendimiento                                          |
| `test`     | Añadir o corregir tests                                        |
| `build`    | Sistema de build o dependencias (npm, etc.)                    |
| `ci`       | Configuración de integración continua                          |
| `chore`    | Tareas de mantenimiento que no tocan src ni tests              |
| `revert`   | Revierte un commit anterior                                    |

### Reglas

1. La descripción va en **español**, en imperativo o infinitivo según el estilo del historial, en minúscula, **sin punto final** y de **72 caracteres o menos** en total en la primera línea.
2. El ámbito (opcional) es el módulo afectado, por ejemplo `vendehumos`, `db`, `routes`, `health`.
3. Si hay un cambio incompatible, añade `!` tras el tipo/ámbito y un pie `BREAKING CHANGE: <explicación>`.
4. El cuerpo explica el **qué y el porqué**, no el cómo. Separado por una línea en blanco. Inclúyelo solo si aporta valor.
5. Si los cambios mezclan propósitos distintos (ej. una feature y un fix no relacionados), propón dividirlos en varios commits y haz stage solo de los archivos de cada uno.
6. Termina el mensaje con este pie, separado por una línea en blanco:

   ```
   Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
   ```

### Pasos

1. Revisa el estado y los diffs de arriba. Si no hay ningún cambio, informa al usuario y no hagas nada.
2. Si no hay nada en staging, haz `git add` solo de los archivos relevantes (nunca `git add -A` a ciegas). **No añadas** archivos que puedan contener secretos (`.env`, credenciales) ni la base de datos `vendehumos.db`; avisa si aparecen.
3. Elige el tipo y ámbito correctos según el diff y el contexto del usuario.
4. Antes de hacer el commit, muestra el mensaje que has preparado al usuario, y preguntale con la tool `askUserQuestion` si le parece bien. Si te dice que no, entonces preparas otro mensaje y le vuelves a preguntar. Cuando acepte el que le muestras, entonces continua con los siguientes pasos.
5. Crea el commit con `git commit -m` (usa varios `-m` o un heredoc para cuerpo y pie).
6. Ejecuta `git status` y `git log -1` para confirmar y muestra el resultado al usuario.

### Restricciones

- **No hagas `git push`.**
- No uses `--no-verify` ni `--amend` salvo que el usuario lo pida.
- Si un hook de pre-commit falla, investiga y corrige la causa; no lo saltes.
