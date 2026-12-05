---
rendering: static
title: Etiquetas QR o número
description: Cómo imprimir y usar el código PK en el paquete — QR o escrito a mano.
---

# Etiquetas QR o número

Cada paquete tiene un código público `PK-…`. La organización lo usa para recibir. **El número es la fuente de verdad**; el QR solo lo codifica.

## Dónde se ven

Desde el seguimiento del aporte:

`/cuenta/donativos/materiales/aportes/[id]/etiquetas`

Ahí hay dos caminos claros:

1. **Pegá el QR** en el paquete (impresión o captura de pantalla).
2. **Escribí el número** `PK-…` a mano si no podés imprimir.

Con una de las dos alcanza.

## Recepción

En el panel de materiales de la campaña, la organización ingresa el mismo código. No hace falta escanear con cámara en este corte.

Consulta pública (sin datos de contacto):

`GET /v1/material-codes/:code`

## Qué no es

- No es ubicación GPS del paquete.
- No sustituye el código del aporte `PV-…` (ese identifica el aporte completo; el `PK-…` identifica el paquete etiquetado).
