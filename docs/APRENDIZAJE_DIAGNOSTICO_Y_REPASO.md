# Diagnóstico, reflexión y repaso personal

Esta guía describe el incremento AJ-03/AJ-24 del 28 de diciembre de 2026. Se utiliza desde la entrada de [preguntas](../index.html), con el mismo banco revisado y el mismo control de elegibilidad jurídica de las demás modalidades. No modifica las preguntas ni les atribuye calibración psicométrica.

## Registrar una primera respuesta

El modo **Diagnóstico sin corrección anticipada** permite elegir una cantidad de preguntas y filtrar por área o unidad. Prioriza preguntas todavía no vistas en su versión actual. Cada sesión usa familias distintas; si no hay suficientes preguntas elegibles, el inicio queda bloqueado y se informa la disponibilidad. El diagnóstico no equivale a la simulación completa de 90 preguntas ni impone un plazo oficial.

Antes de elegir una alternativa, puedes registrar una confianza **baja, media o alta** y escribir tu fundamento personal. Ambos campos son opcionales. Al elegir la primera respuesta, quedan fijados junto con su fecha, antes de mostrar cualquier explicación. Cambiar la alternativa, omitirla después o volver a la pregunta no modifica ese registro inicial. En diagnóstico y simulación, la corrección permanece oculta hasta cerrar la sesión.

El texto escrito antes de responder se guarda como borrador y puede recuperarse al reanudar. Si terminas sin elegir una respuesta, ese texto permanece identificado como borrador; no se cuenta como fundamento de una primera respuesta. El fundamento admite hasta 4.000 caracteres.

## Reflexionar después del resultado

En el resultado de una pregunta con fallo inicial, fallo final u omisión puedes elegir una categoría de error y agregar una nota sobre lo que revisarás. Las categorías disponibles son norma, concepto, lectura, aplicación, memoria, tiempo y otro. La clasificación es personal y opcional: la aplicación no deduce causas psicológicas ni convierte el tiempo de respuesta en un diagnóstico.

Esta reflexión puede editarse después sin alterar la primera respuesta, su confianza o su fundamento. Una pregunta inicialmente incorrecta que luego corregiste conserva ambos hechos y permite registrar la reflexión. La tabla de avance por unidad muestra la cantidad de registros de confianza baja/media/alta, fundamentos iniciales y categorías que tú elegiste. Son conteos de respuestas en sesiones, por lo que una misma pregunta puede aportar más de un registro si la practicas nuevamente.

## Elegir la siguiente práctica

La propuesta de próxima práctica utiliza el historial compatible con la versión actual de cada pregunta. El botón de la sugerencia prepara los controles; puedes revisarlos antes de iniciar.

| Situación del historial | Propuesta |
|---|---|
| Sin exposiciones comparables | Diagnóstico breve. |
| Preguntas cuya fecha de repaso ya llegó | Repaso de esas preguntas, comenzando por las vencidas. |
| Sin vencidas, pero con fallos u omisiones pendientes | Repasar errores. |
| Sin errores pendientes y con preguntas o versiones nuevas | Diagnóstico de una unidad con material pendiente. |
| Todo el material ya visto y sin fechas vencidas | Repaso opcional y fecha del próximo vencimiento disponible. |

Puedes indicar tus minutos disponibles. La propuesta usa una regla interna de **dos minutos por pregunta**, entre una y veinte preguntas y limitada por la disponibilidad de familias. Si no indicas minutos, propone hasta cinco. Es una estimación para organizar la sesión; no fija un tiempo oficial ni predice cuánto demorarás. Esta preferencia se guarda en el respaldo de preguntas y no exige datos del módulo de preparación.

El modo **Repaso por fecha sugerida** selecciona preguntas ya vistas y comparables, sin incorporar preguntas nuevas para completar su cantidad. Prioriza las fechas vencidas. **Repasar errores** considera la última exposición comparable: un fallo inicial sigue siendo un error de aprendizaje aunque la respuesta final de esa misma sesión sea correcta.

### Política interna de fechas

La fecha sugerida se calcula desde el cierre de la última sesión comparable:

- **Un día** si hubo fallo inicial, respuesta final incorrecta u omisión.
- **Siete días** si hubo acierto inicial y no quedó un fallo final u omisión.

Si cambia el contenido exacto o la versión, la pregunta pasa a considerarse pendiente para el nuevo contenido. Las preguntas incluidas en una sesión pero nunca mostradas no se consideran vistas. Los intervalos de uno y siete días son una política interna visible, no una probabilidad de olvido ni una recomendación personalizada acreditada.

## Leer la retención observada

La interfaz muestra **aciertos / repeticiones comparables**, tanto en el total como por unidad. Una repetición entra en el denominador únicamente cuando cumple todas estas condiciones:

1. Es la misma pregunta, con la misma versión y copia exacta del contenido de su exposición anterior registrada.
2. La primera respuesta de aquella exposición fue correcta.
3. La nueva primera respuesta se produjo al menos siete días después del cierre de aquella sesión.
4. La pregunta fue mostrada y tiene una primera respuesta válida en la nueva sesión.

El numerador cuenta cuántas de esas nuevas primeras respuestas fueron correctas. Por ejemplo, **3/4** significa tres aciertos iniciales en cuatro repeticiones diferidas comparables; no describe cuatro preguntas distintas necesariamente. Un **0/0** indica que todavía no hay repeticiones que cumplan las condiciones, no un 0 % de retención.

Se usa la exposición registrada inmediatamente anterior de esa pregunta. Una práctica intermedia reinicia el intervalo; una variante de la misma familia no sustituye a la misma pregunta. Quedan fuera los registros incompatibles, las preguntas nunca mostradas, las repeticiones sin primera respuesta y las comparaciones entre contenidos distintos. Si elegiste una primera respuesta y después la dejaste como omitida, el resultado final conserva la omisión, mientras que esta métrica utiliza la decisión inicial que efectivamente registraste.

Este indicador describe tu práctica registrada. No mide una capacidad psicológica, no acredita calibración poblacional y no permite inferir una probabilidad de admisión.

## Conservación y compatibilidad

El almacenamiento sigue usando el **esquema 7**. Los campos de aprendizaje son opcionales para mantener la compatibilidad con sesiones e historiales válidos de ese esquema que no los tenían. No se reconstruyen confidencias ni fundamentos retrospectivamente. Si una sesión antigua ya tenía una primera respuesta, sus campos iniciales permanecen vacíos y bloqueados; la reflexión posterior se registra por separado.

El respaldo JSON de preguntas conserva borradores, metadatos iniciales, reflexión, configuración e historial. El CSV incorpora confianza inicial, fundamento, categoría personal y reflexión posterior. Los respaldos de los otros módulos siguen siendo independientes.

La importación comprueba los valores permitidos, el límite de texto y la coherencia de la primera respuesta: alternativa válida, correspondencia con la clave cuando está disponible y fechas dentro de la sesión. Una omisión sin primera respuesta no puede declarar un acierto inicial. Un registro incompatible se conserva íntegro entre los antecedentes de recuperación y no alimenta las métricas. El usuario puede exportarlo nuevamente para revisar su origen.

## Comprobaciones del incremento

Las **16 regresiones** de `tests/learning.test.cjs` comprueban selección diagnóstica, familias, campos iniciales inmutables, borradores, compatibilidad del esquema 7, importaciones incompatibles, reflexión personal, prioridad de repaso, intervalos y denominadores de retención, exclusión por cambios de contenido y desglose por unidad.

El recorrido de `tests/learning-browser.cjs` usa el banco real integrado, con datos personales de prueba aislados. Comprueba diagnóstico sin corrección anticipada, respuesta inicial errada y final corregida, campos bloqueados, borrador recuperado tras recargar, reflexión y respaldo restaurados, sugerencia de repaso vencido y retención de 1/1 en un caso controlado. El paso del tiempo se representa mediante fechas sintéticas coherentes dentro del respaldo de prueba; no corresponde a un seguimiento longitudinal de un usuario real.

Ambas comprobaciones pasaron en el entorno de desarrollo; el recorrido se ejecutó con Chromium 143.0.7499.0, sin errores de página ni solicitudes externas y sin desborde a 390 px. También se repitieron satisfactoriamente las nueve regresiones de navegador anteriores del simulador. Esto no certifica el equipo Windows institucional ni sustituye el resultado de CI del commit publicado.

```bash
node --test tests/learning.test.cjs
node tests/learning-browser.cjs
```

El segundo comando requiere Playwright y Chromium en el entorno de desarrollo. Estos requisitos no afectan el uso habitual del paquete estático. El workflow de AJ incorpora ambos conjuntos dentro de sus comprobaciones funcionales y de navegador.
