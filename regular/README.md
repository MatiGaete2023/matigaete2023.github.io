# Perfil regular, fuentes y preparación

Versión del banco y cobertura: **2026-12-28.2**; perfil curricular: **2026-12-28.1**. Objetivo: preparación para una futura postulación al Programa de Formación regular, sin convocatoria ni fecha personal obligatoria.

## Contenido entregado

`perfil-regular.v1.json` y su espejo JavaScript contienen las 70 unidades del temario regular aplicable desde el Programa 92: 16 de público, 13 de civil, 5 de procesal orgánico, 10 de procesal civil, 13 de procesal penal, 10 de penal general y 3 de penal especial. Los nombres conservan el contenido de la fuente oficial; los identificadores REG son internos y estables. El perfil mantiene 90 preguntas como parámetro de extensión de referencia, sin atribuir un reparto oficial por materia ni fijar una duración que no se haya acreditado para el perfil.

`fuentes.v1.json` clasifica 20 fuentes entre normas, temario, parámetros de convocatoria, antecedentes y encargos editoriales. Identifica el duplicado exacto de los dos temarios especiales. Distingue qué sostiene cada documento y qué no permite concluir.

`correspondencias-candidatas.v1.json` conserva 451 candidatos del banco histórico y una propuesta por contenido de sus 109 temas. Los 291 ítems correspondientes a los siete códigos principales no se convierten automáticamente en un banco aprobado. Las correspondencias parciales, especialmente DCI-06 y contenidos de familia que también aparecen en el regular, requieren revisión individual. No hay exclusiones por la sola etiqueta histórica.

`preguntas-revisadas-ia.v1.json` contiene 113 preguntas originales, 113 familias y al menos un ítem en cada una de las 70 unidades. Cada pregunta tiene fuente primaria, localizador, fecha, clave, fundamentos de todas las opciones y una primera revisión jurídica asistida por IA. Las cinco constancias independientes adjuntas cubren los 113 ítems y verifican sus versiones y contenido exacto. Las comprobaciones de integridad confirmaron sus 113 digests. El compilador integra esas revisiones y habilita las modalidades que cumplan sus controles; este archivo fuente no activa por sí solo un banco de práctica.

`cobertura.v1.json` indica por unidad los ítems, familias y reglas trabajadas, junto con vacíos concretos. Su alcance es **cobertura inicial, no exhaustiva**. Por ejemplo, el ítem causal del artículo 491 del Código Penal no resuelve por sí solo todas las teorías de imputación objetiva; el ítem de compensación económica no cubre los regímenes matrimoniales ni el Acuerdo de Unión Civil. El inventario no acredita dominio del usuario, suficiencia para aprobar un examen ni validez psicométrica.

## Módulo de casos y entrevista

`preparacion/index.html` funciona con archivos locales, sin dependencias de servicios externos para escribir o guardar. Se integra con el inicio general y con el módulo de pensamiento crítico. Incluye tres casos originales, cada uno con tres preguntas y guía vinculada a normas; cuatro preguntas originales de entrevista; un dossier inicialmente vacío; autoevaluación por criterio; historial de reintentos; temario con confianza y evidencia personal; pausa y disponibilidad opcional; exportación, vista previa, combinación y restauración de respaldos.

Los archivos JavaScript son espejos de los JSON para permitir la carga local sin `fetch`. La pauta de casos es una adaptación de entrenamiento de la lámina «Pregunta 1» del Acta 462, página 9, con cuatro criterios de niveles 1, 3 y 5. La escala total del ejercicio no se presenta como pauta oficial de un examen completo. La entrevista utiliza como antecedente los cuatro criterios y la escala 1 a 7 de la página 13; el promedio es exclusivamente personal.

Se conserva una copia del contenido de cada caso o pregunta de entrevista al guardar un intento. Así, actualizar el material no reescribe respuestas antiguas. Los borradores se guardan mientras se escribe. Al importar un respaldo incompatible se conserva el avance; al combinar conflictos se mantienen versiones separadas, sin volver a duplicarlas si se reimporta el mismo archivo. La opción **Reemplazar con este respaldo** recupera íntegramente la configuración del respaldo; **Combinar** conserva la configuración actual y lo explica en la vista previa.

Los datos residen en `localStorage` bajo la clave `aj_preparacion_v1`. No están cifrados por este módulo. La disponibilidad de almacenamiento depende del navegador y de su modo de uso; los errores se muestran y permiten descargar lo que permanece en memoria. El respaldo contiene los textos personales completos. Abrir los archivos en otra ruta o navegador no asegura compartir el mismo almacenamiento: usa exportación e importación para trasladarlos.

## Mantenimiento

Las reglas estables están en `REGLAS_ESTABLES_AJ.md`; los datos variables están en los JSON versionados. Un cambio de fuente no se considera detectado automáticamente: debe revisarse la fuente primaria, actualizar la ficha, identificar los ítems afectados y emitir nueva revisión antes de activarlos.

Dos actualizaciones expresamente incorporadas son el plazo de un año del artículo 53 de la Ley 19.880, en el texto consultado que incorpora la Ley 21.850, y el plazo general de quince días del recurso de nulidad del artículo 372 CPP. Cada caso real exige además examinar sus reglas temporales y transitorias. Los datos no se aplican automáticamente a hechos históricos sólo por figurar en la versión actual.

Los borradores de autoría usados para ampliar el lote quedan fuera del paquete integrado. El contenido final es el JSON revisado; no hay un generador que sustituya sus correcciones durante la ejecución.

## Verificación reproducible

El uso normal sólo requiere un navegador con JavaScript y almacenamiento local. No requiere Python, instalación administrativa, cuenta externa ni clave de API. Las siguientes herramientas son de desarrollo y verificación, no dependencias para el usuario:

```sh
node regular/content.test.cjs
node preparacion/state.test.cjs
node preparacion/browser.test.cjs
```

La prueba de navegador necesita Playwright y su Chromium en el entorno de desarrollo. Admite `AJ_PLAYWRIGHT_MODULE`, `AJ_CHROMIUM_EXECUTABLE` y `AJ_PORTABLE_CHROMIUM_MODULE` para un entorno que ya disponga de otro ejecutable. `AJ_QA_SCREENSHOT` permite elegir una ruta externa para evidencia visual. No contiene rutas absolutas del equipo de desarrollo como requisito normal ni crea imágenes dentro del código fuente.

Se comprobaron 14 escenarios de estado, incluidos intentos inmutables, rechazo de respaldo inválido, conservación de datos, vínculos del dossier y combinación idempotente de conflictos. La prueba real en Chromium 143 comprobó escritura y recarga, reintento, dossier y entrevista vinculados, 70 unidades, rechazo de importación inválida, combinación sin duplicación, pausa persistente y ancho móvil de 390 px sin desborde horizontal. Esta evidencia no sustituye el ensayo de integración del paquete completo ni pruebas en una versión concreta del navegador de Windows del usuario.

## Ampliación desde la bóveda personal

Se agregaron 18 ejercicios originales, diez civiles y ocho procesales civiles, después de un nuevo contraste normativo y segunda revisión. El lote revisado se conserva en `evidencia/question-candidates.json`, con la huella indicada en `revision-independiente-ajo-001-018.v1.json`. Los 95 ítems anteriores conservan su contenido revisado. El catálogo de documentos de Obsidian se entrega privadamente; el lector `../boveda/index.html` relaciona sus registros con las unidades y preguntas disponibles. Las notas importadas y las correspondencias preliminares no habilitan preguntas por sí mismas.
