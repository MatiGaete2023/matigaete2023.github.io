# AJ — preparación del Programa de Formación regular

Aplicación de práctica personal para el Programa de Formación regular de la Academia Judicial de Chile. La entrada principal es [`index.html`](index.html). El perfil vigente y las fuentes utilizadas están en [`regular/`](regular/); la aplicación identifica la versión del temario y el tipo de revisión de las preguntas.

## Entradas

| Entrada | Uso |
|---|---|
| [`index.html`](index.html) | Preguntas revisadas, práctica, simulación ciega, historial y respaldo. |
| [`preparacion/index.html`](preparacion/index.html) | Preparación de casos y entrevista. |
| [`boveda/index.html`](boveda/index.html) | Catálogo personal de Obsidian, documentos, tipos y correspondencias con el temario. |
| [`pensamiento-critico/index.html`](pensamiento-critico/index.html) | Ejercicios de pensamiento crítico, con trazabilidad de su versión. |
| [`pf93/revision.html`](pf93/revision.html) | Estación editorial del banco histórico: revisión y vista previa. |
| [`pf93/triaje.html`](pf93/triaje.html) | Alertas formales del banco histórico; no acredita corrección jurídica. |

## Abrir el paquete

Extrae por completo `AJ-preparacion-regular.zip` en una carpeta y abre su `index.html` con tu navegador. Conserva juntas las carpetas del paquete; no abras sólo el HTML dentro del ZIP. El uso normal de preguntas, casos, entrevista y pensamiento crítico no requiere instalar Node.js o Python, tener permisos de administrador ni conectar un proveedor externo.

El proceso de desarrollo genera el archivo en `dist/AJ-preparacion-regular.zip`. CI lo adjunta como artefacto del commit que superó sus comprobaciones. Para trasladar tu avance a otra ruta, navegador o equipo, exporta e importa el respaldo de cada módulo: el almacenamiento del navegador no se traslada con el ZIP.

## Alcance del entrenamiento

El perfil regular documentado contiene 70 unidades en siete áreas. No exige elegir una especialidad. Los cupos de confección del banco histórico no se usan como distribución oficial del examen. La selección entre áreas es una política interna de entrenamiento identificada en la interfaz.

La entrega inicial del 28 de diciembre de 2026 contiene **113 preguntas originales de 113 familias**, con al menos un ítem en cada una de las **70 unidades**. Las dos revisiones asistidas por IA de cada pregunta y su contenido exacto quedan registrados. Esta cobertura inicial no agota los subtemas: el módulo de preparación muestra qué contenido todavía debe ampliarse y permite abrir una práctica filtrada por unidad.

La simulación completa exige 90 familias distintas, elegibles según el mismo control jurídico que utiliza el compilador, y representación de todas las áreas. La aplicación muestra la disponibilidad real: un banco insuficiente permite prácticas menores, pero no se completa con borradores ni repitiendo familias. El inventario aprobado se comprueba con `node scripts/validar_regular.cjs`; el resultado depende de los artefactos efectivamente integrados.

La práctica explica cada respuesta. La simulación ciega muestra únicamente la selección del usuario hasta finalizar. Las alternativas se permutan por sesión y ese orden se conserva al reanudar. El resultado separa aciertos, errores y omisiones; registra respuesta inicial, respuesta final, cambios y revisitas. El reloj de sesión y el tiempo de actividad son medidas distintas. Si la fuente no acredita un plazo oficial, el perfil lo deja sin fijar.

El diagnóstico permite ajustar la cantidad de preguntas y mantiene la corrección oculta hasta el cierre. Puedes registrar confianza y fundamento antes de tu primera respuesta, y clasificar personalmente el error después del resultado. La próxima práctica considera fallos, material pendiente y minutos disponibles; el repaso usa fechas internas visibles. La retención observada compara primeras respuestas de la misma pregunta y versión después de al menos siete días, con un denominador explícito. Las reglas y límites se explican en [Diagnóstico, reflexión y repaso personal](docs/APRENDIZAJE_DIAGNOSTICO_Y_REPASO.md).

## Obsidian y la distribución personal

La ampliación incorpora 18 ejercicios originales sobre vacíos civiles y procesales, revisados contra fuentes normativas primarias. El catálogo de la bóveda se entrega privadamente y el lector relaciona sus registros con las unidades y preguntas disponibles. La distribución pública contiene el lector, sin documentos ni enlaces personales. Una entrega personal puede incluir el índice ya preparado; si hay datos anteriores en el navegador, se conservan y se ofrece una vista previa de incorporación. No hay sincronización automática de Drive. Consulta [el alcance y mantenimiento de la integración](docs/INTEGRACION_OBSIDIAN.md).

## Revisión jurídica y procedencia

El estudiante utiliza exclusivamente `aj/approved-bank.js`. Cada ítem debe tener una revisión completa, una fuente recuperable y un vínculo exacto con la versión del contenido revisado. Cambiar la clave, las alternativas, las explicaciones o la referencia normativa invalida ese vínculo.

La revisión asistida por IA se identifica como tal y no se presenta como revisión humana. La aprobación para práctica jurídica tampoco equivale a calibración psicométrica. Los umbrales empíricos del compilador histórico son controles internos; no acreditan validez poblacional, percentiles ni probabilidad de admisión.

Los archivos `preguntas.js` y `pf93/banco-*.js` se conservan como antecedentes editoriales. Las etiquetas PF92/PF93 no excluyen por sí solas una pregunta: su eventual reutilización exige correspondencia por contenido con el temario regular y revisión de la versión exacta. Las 451 preguntas y 109 temas de PF93 describen ese inventario histórico, no el perfil regular ni la cantidad de preguntas aprobadas.

## Datos personales y recuperación

La aplicación guarda datos en el navegador utilizado. El respaldo JSON incluye historial, sesión abierta, favoritas, configuración, perfil y banco utilizado. La restauración muestra una vista previa y conserva antecedentes en conflicto. Los bancos contenidos en un respaldo no adquieren aprobación por importarlos. Los historiales antiguos y las sesiones incompatibles se archivan sin mezclarlos silenciosamente con las métricas actuales.

Los respaldos son independientes: **Preguntas** guarda su sesión e historial; **Casos y entrevista** guarda respuestas, borradores, dossier y avance; **Pensamiento crítico** exporta su propio JSON; **Bóveda jurídica** conserva su catálogo y versiones en otro respaldo. La estación editorial también conserva un respaldo separado de revisiones. Exportar desde un módulo no incluye los datos de los demás.

No se elimina automáticamente el historial. Los fallos de almacenamiento se muestran en pantalla; si el navegador impide guardar, se puede descargar un respaldo de la sesión conservada en memoria. El CSV usa separador punto y coma y neutraliza celdas que podrían interpretarse como fórmulas en Excel. La aplicación y el CSV no exigen instalar Python ni Node.js en el equipo del estudiante.

## Desarrollo y comprobaciones

La aplicación es estática y usa JavaScript del navegador. Para las pruebas de desarrollo, CI utiliza Node.js 24 y Playwright; estas dependencias no son requisitos del usuario final. No se ha certificado compatibilidad con una versión institucional concreta de navegador o con Windows 10 administrado.

Desde la raíz:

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
node pf93/validar_revision_workflow.cjs
node pf93/validar_compilador_produccion.cjs
python scripts/empaquetar.py
node tests/package-browser.cjs
```

La ejecución funcional reúne **74 comprobaciones: 29 del motor y persistencia, 16 de aprendizaje, ocho de bóveda y empaquetado, 14 del estado de preparación y siete del contenido**. El runner de Node informa 55 subtests, porque las últimas dos suites agrupan internamente sus comprobaciones. Se verificaron además **14 recorridos de navegador**: nueve del simulador, uno de aprendizaje, uno de preparación, uno de integración con el banco real, uno del ZIP extraído y uno de bóveda, en Chromium 143.0.7499.0. El ZIP se abrió mediante `file://`, con el navegador sin conexión, y conservó historial y borrador tras recargar. La prueba de bóveda usó más de 11 MB de datos sintéticos y comprobó guardado, restauración, concurrencia de pestañas, teclado y zoom CSS del 200 %.

Las pruebas de navegador necesitan Playwright y Chromium instalados. `tests/browser.cjs` usa bancos sintéticos aislados para las regresiones; `tests/integration-browser.cjs` utiliza las 113 preguntas reales integradas. El compilador comprueba la segunda revisión y el digest de cada ítem; el validador regular comprueba elegibilidad, familias, siete áreas y presencia en las 70 unidades. El workflow editorial mantiene por separado las comprobaciones históricas de PF93. El empaquetado de desarrollo usa Python 3 con su biblioteca estándar.

## Documentación

- [`docs/AJ_INSTRUCCIONES_ESTABLES.md`](docs/AJ_INSTRUCCIONES_ESTABLES.md): objetivo y reglas estables del proyecto.
- [`docs/AJ_CONTROL_DE_CALIDAD.md`](docs/AJ_CONTROL_DE_CALIDAD.md): alcance y controles de contenido y producto.
- [`docs/APRENDIZAJE_DIAGNOSTICO_Y_REPASO.md`](docs/APRENDIZAJE_DIAGNOSTICO_Y_REPASO.md): diagnóstico, primera respuesta, reflexión personal, sugerencias y retención observada.
- [`docs/ACTUALIZACION_2026-12-28.md`](docs/ACTUALIZACION_2026-12-28.md): cambios técnicos, migración y límites de verificación.
- [`pf93/WORKFLOW_REVISION.md`](pf93/WORKFLOW_REVISION.md): antecedente del flujo editorial; los cambios actuales están en la actualización técnica.
- [`pf93/ESTADO_PROYECTO.md`](pf93/ESTADO_PROYECTO.md): referencia histórica de la compilación PF93, identificada como tal.
- [`INFORME_SIMULADOR_JURIDICO.md`](INFORME_SIMULADOR_JURIDICO.md): informe histórico del banco original.
