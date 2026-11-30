# Recursos existentes de maquinaria y mantenimiento

Los ejemplos representan recursos ficticios ya reconstruidos por el frontend. Mantienen las rutas, los campos y los tipos actuales. No son solicitudes enviadas a una API real. Los recursos de lectura tienen id; al crear un agregado nuevo, el ensamblador omite ese campo y el servidor lo asigna.

## Maquinaria

Ruta de la API configurada para las pruebas: `/machines`.

```json
{
  "id": "17",
  "code": "MOL-17",
  "name": "Rice husker",
  "model": "Fixture HR-10",
  "status": "OPERATIONAL",
  "statusChangedAt": "2026-01-05T13:00:00.000Z"
}
```

El código se normaliza a mayúsculas. Una fecha con desplazamiento -05:00 se serializa en UTC preservando el instante. Los adaptadores admiten una lista directa o el sobre `{"machines": [...]}`; no se inventan otros sobres.

## Registro preventivo

Ruta de las pruebas: `/maintenance-records`.

```json
{
  "id": "rec-17",
  "machineId": "17",
  "type": "PREVENTIVE",
  "performedAt": "2026-01-05T14:30:00.000Z",
  "description": "Clean and lubricate",
  "technicianId": null,
  "technicianName": "Fixture Technician",
  "anomalyId": null,
  "failure": null,
  "cause": null,
  "actionTaken": null,
  "downtimeMinutes": null
}
```

Un técnico puede tener solo nombre; si un recurso contiene un principal IAM, se preserva. Los detalles correctivos del recurso preventivo de salida son explícitamente null.

## Registro correctivo

```json
{
  "id": "rec-18",
  "machineId": "17",
  "type": "CORRECTIVE",
  "performedAt": "2026-01-05T14:30:00.000Z",
  "description": "Replace bearing",
  "technicianId": null,
  "technicianName": "Fixture Technician",
  "anomalyId": "ANM-17",
  "failure": "Motor stopped",
  "cause": "Worn bearing",
  "actionTaken": "Replace bearing",
  "downtimeMinutes": 0
}
```

Cero minutos es un valor válido y distinto de null. La descripción de un correctivo nuevo se deriva de actionTaken. El adaptador del historial admite listas directas o el sobre `{"maintenanceRecords": [...]}`.

## Verificaciones ejecutadas

Los ejemplos se contrastaron con los fixtures y los round trips de `machine-resource-roundtrip.test.js`, `machine-creation-payload.test.js`, `preventive-payload.test.js`, `corrective-payload.test.js` y `resource-collections.test.js` en `tests/maintenance-purchase/`. El store se carga mediante [un helper de Vite](../../tests/support/maintenance-harness.js), con endpoints definidos para pruebas y Axios interceptado antes de crear sus instancias.

## Guías de aceptación

- [Inventario](machine-inventory-acceptance.md)
- [Mantenimiento preventivo](preventive-maintenance-acceptance.md)
- [Mantenimiento correctivo](corrective-maintenance-acceptance.md)
- [Compra y recuperación](purchase-recovery-acceptance.md)

Los casos visuales de esas guías siguen pendientes de ejecución manual. Los ejemplos y los tests de transporte no constituyen una validación del backend real ni del despliegue.
