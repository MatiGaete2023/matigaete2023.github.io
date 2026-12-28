# Integración personal con Obsidian

Esta entrada utiliza un catálogo importado por el usuario. El repositorio distribuye el lector y sus pruebas sintéticas. Los títulos, contenidos, rutas y enlaces de la bóveda personal se conservan en un archivo privado y en IndexedDB del navegador después de importarlo; no forman parte del código público.

La entrega personal puede incluir el catálogo preparado. En ese caso se incorpora al abrir el módulo por primera vez. Si el navegador ya conserva otro catálogo, se ofrece una vista previa; no se sustituye silenciosamente. El empaquetado público de CI se genera sin el índice privado. Para crear una distribución personal, el mantenedor debe pasar `--personal-catalog` y `--output`: tanto el archivo de origen como el ZIP de destino deben estar fuera del repositorio. Usar la ruta de salida pública con un catálogo personal produce un rechazo antes de crear el ZIP.

El empaquetador también detiene la distribución si encuentra dentro de sus rutas de código un JSON con formato `aj-obsidian-catalog` o `aj-obsidian-backup`, el archivo reservado `catalogo-personal.js`, o JavaScript que asigne el catálogo incluido a `globalThis.AJ_PERSONAL_VAULT` o `window.AJ_PERSONAL_VAULT`, aunque ese archivo se haya renombrado. Esta barrera reconoce los artefactos privados de este módulo; no es un detector general de información personal en cualquier archivo. La entrega personal y los respaldos deben mantenerse fuera del repositorio público.

Ejemplo de desarrollo, ejecutado desde la raíz del repositorio, con una carpeta privada hermana:

```bash
python scripts/empaquetar.py --personal-catalog ../privado/catalogo.json --output ../privado/AJ-personal.zip
```

El catálogo distingue leyes, reglamentos, sentencias, doctrina, actos administrativos, conceptos, procedimientos, notas, índices y plantillas. Cada registro conserva procedencia, estado de lectura, correspondencias y, cuando se acreditan, vínculos con preguntas del banco revisado. La correspondencia basada en título o índice debe declararse preliminar y no acredita lectura ni corrección del documento.

## Uso

1. Abrir `boveda/index.html` desde la herramienta AJ.
2. Importar el archivo `AJ_Obsidian_Catalogo_2026-12-28.json` entregado privadamente.
3. Revisar los recuentos y aplicar la incorporación. Se conservan versiones anteriores y conflictos.
4. Filtrar por tipo, tema o texto; abrir la nota en Drive o practicar una unidad en AJ.
5. Descargar el respaldo de esta bóveda antes de cambiar de navegador, equipo o ruta del paquete. Este respaldo es independiente de preguntas, casos y pensamiento crítico.

El lector admite hasta 10.000 registros y 20 MB por importación. Usa IndexedDB para evitar el límite pequeño de `localStorage` ante catálogos de miles de registros. Los fallos de persistencia se muestran; un estado anterior ilegible bloquea su sobrescritura automática. La vista paginada muestra 50 registros a la vez. Los documentos en Drive se abren sólo cuando el usuario pulsa su enlace.

Si tienes dos pestañas abiertas, cada guardado lee y combina los catálogos dentro de la misma transacción de IndexedDB. Así, una pestaña con un estado anterior conserva también las revisiones que ya guardó la otra. La pantalla que guarda recibe el estado combinado; las demás lo ven al recargar o al realizar su siguiente guardado. No se sincroniza la interfaz de todas las pestañas en tiempo real. El respaldo recupera la versión que estaba seleccionada y conserva las demás revisiones y sus conflictos.

Si seleccionas otro archivo mientras el anterior sigue leyéndose, prevalece la selección más reciente. Una lectura anterior que termina tarde no reemplaza la vista previa ni el archivo que se incorporará. Las regresiones de navegador comprueban tanto esta secuencia como el guardado desde dos pestañas, con datos sintéticos y sin acceso a la bóveda personal.

La importación no sincroniza Drive automáticamente, no escribe en la bóveda original y no habilita candidatos para estudiar. Las nuevas preguntas se redactan como ejercicios originales, se cotejan con fuentes primarias, se revisan independientemente y pasan por el compilador común del banco. Las notas, índices y metadatos privados no sustituyen esa revisión.
