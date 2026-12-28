# Integración con una bóveda jurídica personal

La bóveda complementa las fuentes y la preparación; su clasificación previa no sustituye el cotejo jurídico. La aplicación mantiene las 70 unidades del perfil regular. Los temas documentales ajenos al perfil pueden consultarse como material complementario sin convertirse en nuevas unidades oficiales.

## Qué llega al estudiante

El banco incorpora 18 ejercicios originales adicionales, diez civiles y ocho procesales civiles, con fuentes normativas primarias y segunda revisión individual. Sus versiones y digests constan en `regular/revision-independiente-ajo-001-018.v1.json`; el lote fuente exacto se conserva en `regular/evidencia/question-candidates.json`. El compilador comprueba la aprobación vinculada al contenido antes de incluirlo en el banco. Los 95 ítems anteriores conservan sus nueve campos revisados.

El catálogo personal distingue tipos documentales, estado de lectura, ruta de procedencia, enlaces y correspondencias. Una ficha de identificación no se trata como un libro leído. Una asociación basada en título o índice debe declararse preliminar. Los archivos no examinados se mantienen pendientes; ausencia de lectura no significa documento vacío ni ausencia de material pertinente.

## Publicación y privacidad

El repositorio público distribuye únicamente el lector y las preguntas originales cotejadas con fuentes normativas. El catálogo con rutas, títulos y enlaces de Drive se conserva fuera del repositorio y se entrega privadamente. El empaquetador exige que el índice y la salida personal estén fuera del árbol de código. Rechaza los formatos conocidos de catálogos y respaldos privados si aparecen dentro del material que se empaquetaría públicamente. Este control complementa la revisión de los archivos; no es un detector universal de datos personales.

La entrega personal puede incluir el índice ya preparado. Al abrir Bóveda jurídica se incorpora si no existe un catálogo local. Una revisión nueva sobre datos existentes se presenta primero para revisión. Las versiones en conflicto se conservan, incluso si proceden de pestañas distintas, mediante una lectura y escritura dentro de una transacción de IndexedDB.

## Mantenimiento

El índice es una instantánea con fecha y procedencia. No consulta ni modifica Drive automáticamente. Para actualizarlo se inventarían de nuevo los documentos pertinentes, se identifica qué cambió, se conservan las referencias anteriores y se genera otra versión del catálogo. Las claves, configuraciones de complementos y conversaciones auxiliares quedan fuera del inventario documental.

Una nueva pregunta requiere redactar un ejercicio original, comprobar la regla vigente y todas las alternativas, registrar la revisión independiente y recompilar. Una actualización de notas no debe modificar automáticamente una clave aprobada ni cambiar las respuestas históricas del estudiante.
