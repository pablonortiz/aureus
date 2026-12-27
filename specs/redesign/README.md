# Aureus 2.0.3 · Eclipse

Guía de actualización para Android ARM64. El paquete de la app es `com.aureus` y el código de versión es `20003`. Descargá `app-release.apk` desde [la publicación oficial](https://github.com/pablonortiz/aureus/releases/tag/v2.0.3).

La versión 2.0.3 corrige un cierre al recorrer la grilla de videos. Si Android no puede generar una miniatura, vas a ver un ícono de video y podés seguir navegando. El archivo original se conserva. Si ya usás la versión 2.0, instalá el APK encima de la app actual. Esta corrección no cambia el PIN ni requiere migrar la base de datos.

## Novedades

- **Cuentas** abre directamente, con tarjetas deslizables, alias, direcciones ocultables y búsqueda de plataformas entre cuentas. Los registros se administran localmente.
- **Clipboard** permite fijar enlaces y notas, buscar por contenido y volver a bloquear la sección privada al salir. Las carpetas que renombraste se conservan al reabrir.
- **Biblioteca** reúne fotos, álbumes y favoritos. Los archivos permanecen en la papelera hasta que decidas eliminarlos. El control de archivos incluye la papelera.
- **Más** agrupa Finanzas, Buscador, Tareas, Enfoque y Radar. Finanzas incorpora la revisión de reportes de Mercado Pago. Buscador guarda resultados parciales y permite reintentar cada imagen por separado.

## Actualizar sin desinstalar

**Mantené Aureus instalada. No borres sus datos ni fuerces una versión anterior.** Android requiere una identidad y una firma compatibles para actualizar sobre la misma instalación. Desinstalar elimina los archivos privados de la app. [Reglas de actualización de Android](https://developer.android.com/google/play/app-updates) y [almacenamiento específico de la app](https://developer.android.com/training/data-storage/app-specific).

1. Verificá que sea el APK de la publicación oficial, del mismo paquete `com.aureus` y firma compatible. Si Android pide desinstalar, frená. Tené espacio para una instantánea de SQLite y un ZIP del tamaño aproximado de la biblioteca más la base.
2. Tras instalar encima y **antes de migrar el esquema**, al detectar la base 1.x se muestra **Antes de actualizar**. Elegí **Crear una copia**. Si corresponde, ingresá tu PIN anterior. La opción de continuar sin copia omite este resguardo.
3. Guardá la clave completa del ZIP en tu gestor de contraseñas, separada del archivo. Es independiente del PIN y Aureus no puede recuperarla. Elegí un destino local, dejá la app abierta y esperá **Copia verificada**. Guardá otra copia del ZIP cifrado en un lugar seguro.
4. Si hay observaciones o falla la verificación, conservá la instalación y los originales. Revisá el espacio y la copia antes de seguir. Podés extraerla en una computadora de confianza y verificarla con la herramienta de abajo.
5. Tocá **Continuar**. Revisá tus cuentas, una nota privada, una foto, un video y la papelera. En **Biblioteca → ⋯ → Verificar archivos** se revisan SQLite, referencias, rutas y tamaños, incluida la papelera. El control no modifica archivos y no detecta cambios que conserven el tamaño. Conservá el respaldo.

La copia usa [VACUUM INTO de SQLite](https://www.sqlite.org/lang_vacuum.html) y el [selector de documentos de Android](https://developer.android.com/training/data-storage/shared/documents-files). Incluye `aureus.db` completa, `index.json` y los originales `.vault` disponibles, incluso los que estén en la papelera o sin registro. Las miniaturas regenerables quedan afuera. [zip4j](https://github.com/srikanth-lingala/zip4j) cifra el contenido de cada entrada con AES-256 usando una contraseña aleatoria de 128 bits. Los nombres genéricos de las entradas, sus tamaños y la cantidad son visibles. Se compara el SHA-256 de lo escrito con una relectura del archivo. Es un control de escritura, independiente de probar la extracción.

### Recuperar una copia

La recuperación disponible es **manual en computadora**. El ZIP no se restaura desde la app. Usá únicamente una copia propia en una carpeta privada sin sincronización. Tanto los archivos extraídos como la salida de `--recuperar` quedan **sin cifrar**. La base incluye datos privados y el PIN. No subas la base, el índice ni los archivos a un servicio web.

Con 7-Zip y Python 3, desde la raíz del proyecto, elegí directorios nuevos. Ingresá la clave cuando 7-Zip la pida para que no quede en el historial del shell.

```bash
umask 077
7z x "/ruta/Aureus-....zip" -o"/ruta/privada/copia"
python3 -B tools/leer_copia.py "/ruta/privada/copia"
python3 -B tools/leer_copia.py "/ruta/privada/copia" --recuperar "/ruta/privada/recuperados"
```

[La herramienta](../../tools/leer_copia.py) abre SQLite en modo de solo lectura, verifica integridad y referencias, y muestra conteos sin imprimir el contenido. La salida opcional copia los originales que coinciden en tamaño, antepone el ID y distingue la papelera. Nunca sobrescribe un directorio existente. Código de salida `0` indica controles correctos, `1` diferencias y `2` revisión interrumpida. Conservá el ZIP entero aunque falten correspondencias. Los archivos sin registro siguen en `files/`. Las cuentas, las notas y demás tablas quedan en `aureus.db`, que podés inspeccionar con un lector SQLite local de confianza.

### Comparar antes y después

Para una comprobación independiente, guardá otra copia apenas termines la migración y antes de editar datos. Usá la clave de cada ZIP para extraerlos en dos carpetas privadas distintas. Primero revisá cada carpeta con `leer_copia.py`. Después comparalas en este orden.

```bash
python3 -B tools/comparar_copias.py "/ruta/privada/anterior" "/ruta/privada/posterior"
```

[El comparador](../../tools/comparar_copias.py) busca cada fila previa en las columnas originales, verifica la conversión de estados de 1.4 y compara los originales del índice byte por byte, incluida la papelera. Acepta nuevas tablas, columnas y filas. Una edición posterior también puede marcar diferencias. Si sale con `1`, conservá ambos ZIP y revisá las tablas indicadas. Si sale con `2`, la verificación quedó incompleta. No modifica la instalación ni las copias.

### Límites de privacidad

- La copia sí está cifrada. La biblioteca de trabajo y SQLite conservan el formato 1.x en el espacio privado de Android, sin cifrado adicional de Aureus. El PIN sigue guardado en la base. `.nomedia` oculta los archivos de los indexadores habituales. Las pantallas sensibles usan [FLAG_SECURE](https://developer.android.com/security/fraud-prevention/activities). `allowBackup=false`. No dependas de una restauración automática.
- Se valida el PIN actual antes de cambiarlo y se bloquea su eliminación si hay contenido protegido. Al copiar texto privado se usa la [marca de contenido sensible de Android](https://developer.android.com/privacy-and-security/risks/secure-clipboard-handling). El texto sí pasa al portapapeles del sistema.
- La importación de fotos y videos comprueba los bytes escritos y registra los archivos antes de ofrecer eliminar originales compatibles. Conservá los originales hasta revisar la copia. La app no pide permiso de cámara ni acceso general a la galería en Android moderno. Mantiene permisos de almacenamiento heredados hasta Android 9.

## Importar desde Mercado Pago

Importación local del reporte de [Todas las transacciones de Mercado Pago](https://www.mercadopago.com.ar/developers/es/docs/reports/account-money/how-to-use). Se leen [los campos documentados](https://www.mercadopago.com.ar/developers/es/docs/reports/account-money/report-fields) `SOURCE_ID`, `TRANSACTION_TYPE`, `SETTLEMENT_NET_AMOUNT`, `SETTLEMENT_CURRENCY` y `SETTLEMENT_DATE` o `SETTLEMENT_DATE_SHORT`. Se toma el neto con su signo en ARS. El archivo debe ser CSV UTF-8 de hasta 2 MB y 5.000 filas.

- Se descartan filas inválidas o en otra moneda y se informa la cantidad. La clave por tipo e identificador frena repeticiones dentro del archivo y entre importaciones. Si el proveedor reutiliza ambos campos para devoluciones parciales, hay que contrastarlas con el reporte.
- Una coincidencia de fecha e importe con signo queda para revisión. Los retiros, devoluciones, transferencias identificadas y otros movimientos especiales se eligen individualmente. Revisá los pases entre cuentas propias para no duplicar gastos. Solo se escribe al confirmar, en una transacción.
- La prueba usó ejemplos ficticios. Falta contrastar el formato que exporta cada cuenta particular. No hay acceso al banco, al correo ni a notificaciones financieras.

Probá primero con el [CSV ficticio](Movimientos-de-prueba.csv) en una instalación de prueba. «Marcar pagos» selecciona dos operaciones por un neto de $21.499,75. Al volver a importar el archivo tras confirmarlas, quedan para revisión una transferencia y una devolución.

## Pruebas de migración

Las pruebas con datos ficticios cubrieron dos orígenes publicados. En Android 14 se verificó la actualización de 1.4.0 con la conversión de `is_registered` en los estados de plataforma. En Android 16 se verificó la actualización de 1.5.0 con los tres estados existentes.

Se compararon las filas anteriores, las referencias de SQLite y los bytes de una foto, un video y una foto en la papelera desde 2020. También se verificaron los ZIP con 7-Zip. Estos ensayos no pueden certificar los datos ni la firma de otro dispositivo. Guardá tu propia copia antes de migrar.

Los comandos de compilación y pruebas están en la [guía del repositorio](../../README.md#setup).
