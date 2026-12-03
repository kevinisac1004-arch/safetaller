# SafeTaller

Sistema web academico para el registro y seguimiento de inspecciones de seguridad y medidas correctivas en un taller automotriz.

## Advertencia
La clasificacion mostrada es educativa y preliminar. No reemplaza una matriz IPERC aprobada, una inspeccion oficial ni la evaluacion realizada por un profesional competente.

## Ejecucion
1. Abra la carpeta `safetaller` en Visual Studio Code.
2. Ejecute `index.html` con Live Server.
3. Use Chrome o Edge actualizado.
4. Los datos se guardan en LocalStorage con la clave `safetaller_registros`.

## Estructura
- `index.html`: inicio.
- `paginas/`: modulos del sistema.
- `css/estilos.css`: diseno responsive.
- `js/`: logica, validaciones y persistencia.
- `data/registros.json`: seis registros simulados.
- `img/`, `media/`, `documentos/`: recursos pendientes de reemplazo o incorporacion.

## Datos simulados
El archivo JSON contiene exactamente seis registros ficticios, cada uno marcado con `esSimulado: true`. No representan una empresa ni condiciones reales.

## Limitaciones
- No existe servidor ni base de datos remota.
- Los datos no se sincronizan entre dispositivos.
- Borrar los datos del navegador puede eliminar los registros.
- La importacion y exportacion JSON sirve como respaldo manual.
- No se debe almacenar informacion personal sensible.
