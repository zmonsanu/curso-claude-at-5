---
name: owasp-findings
description: Procedimiento y plantilla de informe para auditar código con el OWASP Top 10 (2021). Define cómo analizar un paquete por categorías y el formato exacto de los hallazgos. La usan los agentes owasp-auditor-acceso y owasp-auditor-config.
---

# Auditoría OWASP Top 10 (2021): procedimiento y plantilla

## Categorías de referencia
A01 Broken Access Control · A02 Cryptographic Failures · A03 Injection · A04 Insecure Design · A05 Security Misconfiguration · A06 Vulnerable and Outdated Components · A07 Identification and Authentication Failures · A08 Software and Data Integrity Failures · A09 Security Logging and Monitoring Failures · A10 SSRF.

## Procedimiento
1. Cubre SOLO las categorías que te asignen; otro auditor cubre las demás.
2. Análisis estático de solo lectura: no modifiques ni crees archivos. Ignora `node_modules`, `dist` y `.angular`.
3. Lee `CLAUDE.md` para entender la arquitectura. Revisa rutas, controllers, services, repositories, middlewares de auth, config, `errorHandler`, scripts y dependencias (`package.json`, lockfile).
4. Reporta solo hallazgos verificados leyendo el código. Si dudas, dilo explícitamente.
5. Si un hook bloquea la lectura de un archivo (p. ej. `.env`), no lo esquives: anótalo y sigue.
6. Si ves algo relevante de otra categoría, ponlo en «Notas fuera de alcance».
7. Escribe en español, de forma concisa.

## Plantilla de hallazgo
Ordena los hallazgos de más a menos crítico (Crítica, Alta, Media, Baja).

```markdown
### N. [Axx Nombre de la categoría] Severidad: título corto
- **Archivos:** `ruta/relativa.ts:línea`, `otra/ruta.ts:línea`
- **Descripción:** qué falla y por qué es un problema.
- **Explotación:** escenario concreto y breve (quién, qué petición, qué obtiene).
- **Arreglo:** recomendación accionable.
```

Criterios de severidad:
- **Crítica:** control total o acceso a datos ajenos sin apenas esfuerzo.
- **Alta:** explotable con impacto serio, o defensa clave ausente.
- **Media:** impacto limitado o requiere condiciones concretas.
- **Baja:** endurecimiento, información o impacto mínimo.

## Plantilla de informe completo
```markdown
## Hallazgos
(lista de hallazgos con la plantilla anterior)

## Categorías sin hallazgos
- **Axx:** qué comprobaste para concluir que no hay problema.

## Aspectos correctos verificados
- ...

## Notas fuera de alcance
- ...
```
