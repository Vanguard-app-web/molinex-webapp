# Aceptación del mantenimiento correctivo

El mantenimiento correctivo documenta falla, causa, acción y tiempo de parada para una máquina registrada. Estas comprobaciones usan valores ficticios y transporte simulado. No alteran umbrales operacionales, el estado de la máquina ni reglas del backend.

## Preparación

En una instancia local controlada, abrir `/assets/maintenance/corrective/new?machineId=17` con permiso de mantenimiento. Datos base: técnico `Fixture Technician`, falla `Motor stopped`, causa `Worn bearing`, acción `Replace bearing`, cero minutos de parada, anomalía opcional `ANM-17` y fecha `2026-01-05T09:30:00-05:00`.

## Casos y resultados esperados

| Caso | Entrada o pasos | Resultado esperado |
| --- | --- | --- |
| COR-01 | Guardar los datos base | type CORRECTIVE; descripción igual a la acción; downtimeMinutes 0 se conserva y no se convierte a null |
| COR-02 | Omitir falla, causa o acción, o usar espacios | Los detalles correctivos se rechazan; no se construye un registro válido |
| COR-03 | Usar falla y causa de 250 caracteres y acción de 500; luego exceder cada límite | Los límites son inclusivos; el exceso se rechaza por campo |
| COR-04 | Probar minutos 0, 1 y 1440, después -1, 0.5, texto y valores no finitos | Solo números enteros no negativos son válidos para los detalles correctivos |
| COR-05 | Guardar con y sin anomalía | Se conserva ANM-17 cuando existe; se serializa null si no existe; la referencia admite hasta 100 caracteres |
| COR-06 | Recibir un id asignado por el servidor | El historial muestra ese id y mantiene la máquina de referencia; el borrador continúa sin id |
| COR-07 | Simular máquina desconocida o POST rechazado | Sin escritura para máquina desconocida; sin fila nueva al rechazarse el POST; mensaje de la operación correspondiente |
| COR-08 | Consultar una colección con tipo desconocido | El ensamblador rechaza el recurso; no clasificarlo silenciosamente como preventivo |

## Evidencia y límites

Ejecutadas con Node y Axios simulado: `corrective-required-details.test.js`, `corrective-boundaries.test.js`, `corrective-payload.test.js`, `resource-collections.test.js`, `unknown-machine-no-write.test.js` y `server-assigned-write-identities.test.js` en `tests/maintenance-purchase/`.

Los pasos de navegador COR-01 a COR-08 son propuestos y no se marcan como ejecutados. Las pruebas no garantizan envío de notificaciones, actualización automática del estado de maquinaria ni existencia real de una anomalía en el backend: solo conservan su referencia actual.

Fuentes: [formulario](../../src/asset-maintenance-management/presentation/views/maintenance-record-form.vue), [detalles correctivos](../../src/asset-maintenance-management/domain/model/corrective-maintenance-details.js) y [ensamblador](../../src/asset-maintenance-management/infrastructure/assemblers/maintenance-record.assembler.js).
