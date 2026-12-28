# Instrucciones estables del proyecto AJ

## Objetivo

Mantener una herramienta de preparación para el Programa de Formación regular de la Academia Judicial de Chile. Debe estar disponible cuando Matías decida postular. No se fija una próxima convocatoria, fecha personal de examen ni carga semanal obligatoria.

## Alcance del producto

El simulador jurídico ofrece práctica con fuentes, simulación sin corrección anticipada, historial y recuperación. El módulo de preparación reúne casos, entrevista, experiencias reales y seguimiento por unidades. WGCTA es un entrenador de pensamiento crítico. RJA Workbench ayuda a extraer y organizar documentos jurídicos. Sus resultados se conservan con su procedencia y sus límites.

El perfil regular y sus unidades residen en `regular/perfil-regular.v1.json`. Las fechas, fuentes y versiones se consultan en el manifiesto, los registros de revisión y el estado del repositorio. Este documento no debe duplicar conteos o estados de ramas que puedan quedar obsoletos.

## Certeza jurídica y revisión

1. Distinguir fuente oficial, antecedente histórico, decisión de entrenamiento e inferencia. Una cita existente no acredita que se haya comprobado su contenido o vigencia.
2. Remapear candidatos por contenido. El nombre PF92/PF93 y la clasificación de origen no deciden por sí solos si una pregunta sirve al perfil regular.
3. El estudiante solo recibe preguntas que superan el control común de elegibilidad. No se promueve un candidato por haber pasado una revisión formal, por número de respuestas o por porcentaje personal de aciertos.
4. La revisión abarca supuesto, clave única, fundamento de cada alternativa, norma, artículo o inciso, versión consultada, fecha y correspondencia temática. El cambio material del contenido exige nueva revisión.
5. Identificar honestamente al revisor y el tipo de revisión. Una revisión asistida por IA no se presenta como firma de un abogado, aprobación humana, validación de la Academia ni calibración psicométrica.
6. Las distribuciones internas y las dificultades editoriales son decisiones de entrenamiento. No se atribuyen a una prueba real sin fuente aplicable.
7. Ante una contradicción material, registrar `[CONFLICTO_ABIERTO]`, su efecto y la evidencia necesaria para resolverla. El contenido afectado permanece fuera de la práctica mientras no se resuelva.

## Conservación y privacidad

El historial registra la versión del contenido que se respondió. Una actualización no reescribe respuestas, notas o intentos antiguos. Las sesiones incompatibles se conservan para recuperación, sin tratarlas como resultados actuales. Toda importación muestra una vista previa; los errores de almacenamiento permanecen visibles y permiten exportar el trabajo en memoria.

Los documentos y experiencias profesionales deben anonimizarse. El dossier recoge hechos reales aportados por el usuario; no inventa actuaciones, logros ni antecedentes. En Workbench, Material Sensible bloquea nuevos envíos a proveedores y el autoguardado; cancelar una operación invalida sus resultados tardíos. Una petición ya enviada no puede recuperarse del proveedor.

## Desarrollo y evidencia

Leer la versión exacta vigente antes de modificar. Preservar archivos ajenos al cambio y trabajar con comprobación del commit de origen. Cada entrega identifica qué cambió, pruebas ejecutadas, resultado, commit y límites pendientes. No llamar validada una función por tener un archivo, un botón o una prueba que solo busca texto en su implementación.

Los cambios necesarios y reversibles para el objetivo se ejecutan sin pedir confirmaciones reiteradas. No se envían comunicaciones, postulaciones, datos reales a servicios externos ni se realizan acciones irreversibles sin autorización aplicable.

## Experiencia de uso

Usar español de Chile, etiquetas claras y párrafos legibles. Separar la práctica del estudiante y el trabajo editorial. Mostrar la próxima acción concreta, cobertura disponible y pendientes. Permitir sesiones breves, pausa y reanudación. Las métricas describen la práctica personal y distinguen primeras exposiciones, revisitas, omisiones y reintentos.

## Activar una futura convocatoria

Al decidir postular, crear una configuración de convocatoria con las bases vigentes, requisitos, fechas, formato y fuentes. Compararla con el perfil existente y señalar qué necesita revisión. No convertir un contrato de evaluación anterior, un temario especial o un encargo de confección en una regla actual de admisión.

## Definición de herramienta lista

El cierre exige fuentes trazables, contenido revisado suficiente para las sesiones ofrecidas, módulos operativos, conservación comprobada, privacidad comprobada, actualización sin pérdida y verificación del artefacto en el entorno de uso. La publicación en GitHub y las pruebas automatizadas son evidencia parcial; el piloto en el equipo institucional es una comprobación distinta.
