# Control de calidad y mantenimiento de AJ

Este protocolo expresa criterios de aceptación. El resultado de cada ejecución debe registrarse con fecha, commit, entorno y evidencia. Que un criterio figure aquí no significa que haya sido ejecutado.

## Contenido jurídico

| Control | Criterio de aceptación | Acción si falla |
| --- | --- | --- |
| Correspondencia | Cada unidad remite a la transcripción y página del temario regular; cada pregunta declara unidades existentes. | Corregir el mapeo y dejar la brecha visible. |
| Fundamento | Norma, localizador, versión, fecha y URL comprobados; supuesto delimitado; una clave defendible. | Retirar de práctica y registrar la incidencia. |
| Distractores | Cada alternativa incorrecta tiene una razón jurídica específica; no se confunde plausibilidad con corrección formal. | Revisar el ítem y aumentar su versión. |
| Integridad de revisión | La aprobación corresponde al contenido exacto que usa el estudiante. | Invalidar la aprobación anterior hasta nueva revisión. |
| Inventario | Las sesiones ofrecidas cuentan con preguntas y familias suficientes y cobertura declarada. | Bloquear la sesión que no pueda construirse. |
| Cobertura | Diferenciar unidad con un ítem, subtema cubierto y dominio demostrado. | Mantener la etiqueta de cobertura inicial y el pendiente sustantivo. |
| Autoría | Revisor, tipo de revisión y origen están visibles; una revisión de IA no figura como humana. | Corregir metadatos y el texto de presentación. |

No se interpreta el total de preguntas elaboradas en una licitación como banco aprobado, ni sus cupos como reparto oficial de las preguntas de examen.

## Flujos del estudiante

Comprobar con el banco real: práctica, corrección fundamentada, simulación sin clave visible antes del cierre, cambio de respuesta, omisión, revisita, pausa, recarga, cierre, historial y exportación. El cierre debe cumplir `correctas + incorrectas + omitidas = total` y conservar el orden de alternativas que vio el usuario.

Las preguntas nunca mostradas conservan su condición de no vistas para la analítica de exposición, aunque cuenten como omitidas en el resultado del simulacro. La dificultad editorial y los aciertos personales no se convierten en percentiles o probabilidades de admisión.

## Recuperación y actualización

Realizar una restauración completa en un navegador limpio y otra sobre datos existentes. Comprobar configuración, favoritas, sesión abierta, historial, versiones, borradores y conflictos. Reimportar el mismo respaldo no debe multiplicar registros. Un archivo inválido, una versión futura o una cuota agotada no deben borrar silenciosamente el trabajo anterior.

Antes de cambiar un perfil, norma o banco, exportar un respaldo y registrar las preguntas afectadas. Mantener el contenido histórico con el cual se respondió. Una sesión que ya no es compatible se archiva para recuperación. No se reutiliza automáticamente su aprobación para un texto nuevo.

## Casos y entrevista

Guardar cada intento con su enunciado y referencia de pauta. Repetir un ejercicio crea otro intento. Las autoevaluaciones deben explicarse como tales. El dossier se forma con experiencias reales y se conserva al restaurar; ninguna pantalla debe aparentar una evaluación psicológica profesional o una predicción de selección.

## Workbench

Probar el cambio a Material Sensible con una operación de IA en curso, la cancelación, el cambio de proyecto y el borrado de claves de sesión. Las respuestas tardías no pueden reactivar el modo conectado ni sobrescribir el proyecto activo. Verificar importación y reexportación de estructuras antiguas con credenciales ficticias, rechazo de versiones desconocidas y conservación de contenido legítimo.

En el paquete, comprobar el origen local estable, el conflicto de puerto visible, los tipos MIME de módulos y el funcionamiento del PDF tras la preparación offline. Los resultados de IA se mantienen como candidatos con referencias a página y texto; una extracción de evidencia no sustituye revisión jurídica.

## Entrega y piloto

| Entorno | Evidencia esperada |
| --- | --- |
| Integración automática | Instalación limpia, validadores, regresiones, compilación y artefacto ligados al commit. |
| Navegador automatizado | Interacciones reales y recuperación; revisión de tamaños de pantalla y errores de consola. |
| Windows institucional | Inicio con permisos normales, dependencias disponibles, carga de documento sintético, reapertura offline y restauración. |
| Actualización | Reemplazo del programa conservando el mismo origen y perfil, seguido de recuperación del trabajo previo. |

No declarar un piloto institucional ejecutado a partir de una compilación Linux, de una captura o de un flujo de GitHub. Registrar los requisitos reales: Node portable para el servidor alternativo, o WebView2 cuando corresponda al empaquetado de escritorio.

## Registro de ejecución

Para cada entrega, conservar: repositorio y commit; alcance de archivos; validaciones y conteos observados; artefacto y ejecución de CI; fallos corregidos; incidencias pendientes y condición para cerrarlas. Los informes anteriores se conservan como antecedentes y se enlaza el estado vigente desde el README.
