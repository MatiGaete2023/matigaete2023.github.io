# Actualización técnica AJ — 28 de diciembre de 2026

## Base y alcance

El delta del simulador parte de `main` en `d9be8dcea7ac55df2da63a1a017f727963ee70d2`. En la comprobación inicial, los 50 archivos de la rama del PR 3 tenían los mismos blobs que `main`; no fue necesario fusionar ese contenido. Los archivos ajenos al simulador se conservan. La publicación y el resultado de CI remoto deben comprobarse sobre el commit finalmente integrado.

La entrada de estudio pasa a ser el perfil regular. `pf93/revision.html` queda como estación editorial del inventario histórico, con vista previa separada del entrenamiento. Los módulos de casos, entrevista y pensamiento crítico tienen sus propias funciones y limitaciones documentadas.

## Controles implementados

| Cambio | Objetivo y comportamiento |
|---|---|
| Control jurídico compartido en `aj/eligibility.js` | Impedir discrepancias entre interfaz, selector y compilador. Exige evidencia completa y vinculación a la versión exacta. |
| Perfil regular versionado | Clasificar por contenido, sin especialidad obligatoria y sin convertir cupos editoriales en ponderaciones oficiales. |
| Banco aprobado separado | Mantener borradores y revisiones insuficientes fuera del modo estudiante. |
| Simulación ciega y alternativas permutadas | Evitar retroalimentación durante la simulación y pistas por posición fija de la clave. |
| Familias de preguntas | No completar un examen repitiendo variantes del mismo contenido. |
| Cronometría y eventos de respuesta | Separar reloj, actividad, primera respuesta, cambios, visitas y revisitas. La primera selección tras navegar no se registra como cambio. |
| Omisiones y exposición | Contabilizar todos los ítems del examen al cerrarlo; los nunca mostrados no se convierten en reintentos futuros. |
| Analítica y práctica por unidad | Mostrar primeras respuestas y reintentos por área y unidad; abrir una práctica temática desde las brechas visibles del módulo de preparación. |
| Diagnóstico y reflexión personal | Registrar confianza y fundamento antes de la primera respuesta, mantenerlos inmutables y permitir una clasificación posterior del error elegida por el usuario. |
| Sugerencias, repaso y retención observada | Priorizar fechas internas de repaso y material pendiente; comparar primeras respuestas diferidas de la misma pregunta y contenido, con denominador explícito. |
| Migración y respaldo versionados | Preservar antecedentes, previsualizar restauración y conservar conflictos sin sobrescritura silenciosa. |
| Fallos visibles | Informar cuando el navegador no permite persistir, conservando el respaldo descargable de los datos en memoria. |
| Pruebas y CI | Comprobar el motor, recorridos del navegador y el banco real; mantener los controles editoriales históricos por separado. |

## Formatos de almacenamiento

El estudiante usa el esquema 7 en `aj-regular-v7`. La estación editorial usa esquema 3 en `aj-pf93-review-v3`. Las claves anteriores no se borran al migrar. El esquema antiguo del estudiante se archiva y sus métricas no se presentan como equivalentes a las actuales. En la revisión editorial, una aprobación antigua sin evidencia vinculada a la versión debe comprobarse de nuevo; la decisión anterior queda preservada.

El respaldo del estudiante contiene estado, perfil y banco. Al importar, se validan formato, contadores y compatibilidad de la sesión. Si ya existe información local, los registros idénticos se deduplican y los conflictos se conservan para recuperación. Los ajustes entrantes se aplican en un navegador limpio; si hay ajustes distintos, se conserva el estado actual y se informa el conflicto. Aplicar una vista previa vuelve a comparar con el estado actual para no perder cambios realizados entre ambos pasos.

Un banco importado se conserva como antecedente y no reemplaza automáticamente el artefacto aprobado. Una sesión cuya pregunta o perfil cambió se archiva, en vez de reanudarse sobre una clave distinta. Los historiales válidos conservan una copia del contenido usado para poder explicar resultados anteriores.

Cada módulo conserva un respaldo propio. El JSON de preguntas no incluye los datos de casos y entrevista, pensamiento crítico, bóveda ni la estación editorial. Para trasladar todo el trabajo, hay que exportar los respaldos de los módulos utilizados y restaurarlos en sus respectivas pantallas. Cambiar de carpeta u origen del navegador no garantiza compartir el almacenamiento anterior.

El incremento de aprendizaje mantiene el esquema 7 y agrega campos opcionales para borradores, confianza, fundamento inicial y reflexión posterior. Los registros válidos anteriores siguen siendo compatibles, sin inventar metadatos de sus primeras respuestas. La importación conserva como recuperación los registros con una primera respuesta incoherente o fuera del intervalo de la sesión, y los excluye de las métricas. La [guía de diagnóstico y repaso](APRENDIZAJE_DIAGNOSTICO_Y_REPASO.md) documenta el uso y las condiciones exactas de comparación.

## Verificación técnica realizada

El conjunto integrado reúne **74 comprobaciones funcionales satisfactorias**: 29 del motor, revisión, migración, restauración y analítica; 16 de aprendizaje; ocho de bóveda y empaquetado; 14 del estado de preparación; y siete del contenido. El runner de Node registra 55 subtests, porque las suites de preparación y contenido agrupan internamente sus 14 y 7 comprobaciones. Estos dos conteos describen la misma ejecución y no deben sumarse.

Con Playwright y Chromium **143.0.7499.0**, se ejecutaron **14 recorridos satisfactorios**:

- Nueve regresiones del simulador: práctica, bloqueo por inventario insuficiente, examen ciego, reanudación y orden de alternativas, omisiones, restauración de ajustes, migraciones, almacenamiento bloqueado, revisión editorial y ancho de 390 px.
- Un recorrido de aprendizaje: diagnóstico ciego, metadatos iniciales inmutables, borradores y reflexión restaurados, repaso vencido y retención con denominador controlado mediante fechas sintéticas.
- Un recorrido de bóveda: más de 11 MB sintéticos, persistencia y recarga, respaldo, cuota agotada recuperable, HTML tratado como texto, última selección de archivo, concurrencia entre pestañas, teclado, móvil y zoom CSS del 200 %.
- Un recorrido de preparación: dos intentos de casos, dossier e intento de entrevista vinculados, 70 unidades, rechazo de respaldo inválido, combinación sin duplicación, pausa persistente y ancho de 390 px sin desborde ni errores de página.
- Un recorrido integrado con el banco real: simulación de 90, una respuesta y 89 omisiones, corrección oculta hasta el cierre, navegación entre tres módulos, práctica filtrada por unidad, historial conservado y anchos de 390, 768 y 1440 px. No se detectaron errores de página ni peticiones externas durante ese recorrido.
- Un recorrido sobre el ZIP real extraído: apertura mediante `file://` con el navegador sin conexión; práctica en los tres módulos; historial de preguntas y borrador de caso conservados tras recargar. No se detectaron errores de página ni peticiones externas. Esta prueba usa el artefacto generado, sin servidor local.

Las regresiones del simulador utilizan bancos sintéticos aislados; el recorrido integrado utiliza el artefacto real. Los nueve validadores heredados también se ejecutaron correctamente. Estos controles acreditan sus condiciones codificadas y no sustituyen la revisión jurídica.

La compilación y los validadores del banco real comprobaron **113 preguntas, 113 familias, 70 unidades representadas, siete áreas y cero ítems rechazados**. Se cotejaron los 113 digests de las revisiones independientes con el inventario final. El contenido tiene revisión asistida por IA identificada y dificultad editorial inicial; al menos un ítem por unidad no equivale a cobertura exhaustiva de sus subtemas.

Comandos del conjunto integrado, desde la raíz:

```bash
node scripts/compilar_regular.cjs --check
node scripts/validar_regular.cjs
node --test tests/*.test.cjs preparacion/state.test.cjs regular/content.test.cjs
node scripts/verificar_componentes.cjs
node tests/browser.cjs
node tests/learning-browser.cjs
node preparacion/browser.test.cjs
node tests/integration-browser.cjs
node tests/vault-browser.cjs
python scripts/empaquetar.py
node tests/package-browser.cjs
```

El ZIP se genera en `dist/AJ-preparacion-regular.zip`, con las entradas y dependencias estáticas de los módulos. Excluye fuentes de pruebas, `node_modules` y archivos ajenos al proyecto. Para utilizarlo, extraerlo por completo y abrir el `index.html` de su raíz; conservar juntas sus carpetas. Node.js, Playwright y Python son herramientas de desarrollo y empaquetado, no requisitos del uso habitual del estudiante.

## Límites

No se ha realizado un piloto en el equipo Windows institucional de Matías ni se ha acreditado calibración psicométrica poblacional. Las pruebas descritas se ejecutaron en el entorno automatizado y no certifican un navegador institucional concreto ni la apertura del CSV en Excel 2010. Los ensayos de restauración usan archivos controlados; se recomienda conservar un respaldo antes de migrar datos personales existentes. La revisión asistida por IA queda identificada y no se atribuye a una persona. La publicación y la ejecución de CI remoto deben comprobarse por separado sobre el commit entregado.
