# Aceptación del mantenimiento preventivo

Esta guía comprueba que una actividad preventiva queda asociada a una máquina existente, con descripción, fecha y técnico responsable. Se conserva el contrato actual; no se añaden campos correctivos al flujo preventivo.

## Preparación y datos

En una instancia local de pruebas, abrir `/assets/maintenance/preventive/new?machineId=17` con permiso de mantenimiento. La máquina 17 debe existir en el inventario simulado. Usar fecha `2026-01-05T09:30:00-05:00`, responsable `Fixture Technician` y descripción `Clean and lubricate`.

## Casos y resultados esperados

| Caso | Pasos | Resultado esperado |
| --- | --- | --- |
| PRE-01 | Cargar el formulario con machineId conocido en la URL | La vista precarga esa máquina después de cargar el inventario; muestra su código, nombre, modelo y estado |
| PRE-02 | Guardar los datos base | POST a `/maintenance-records`, type PREVENTIVE, fecha ISO UTC e id omitido; el servidor asigna el id del historial |
| PRE-03 | Omitir máquina, fecha, responsable o descripción | No se construye un registro de dominio válido; revisar los mensajes de los campos en la comprobación manual |
| PRE-04 | Usar responsable de 100 caracteres y descripción de 500; después exceder los límites | Límites inclusivos válidos; textos mayores o vacíos rechazados por sus objetos de valor |
| PRE-05 | Intentar registrar contra una máquina inexistente | El store añade `maintenance.errors.unknown-machine` y no realiza POST |
| PRE-06 | Simular respuesta 403 al guardar y luego una respuesta 201 | No se añade historial optimista al fallar; el reintento añade solamente el recurso exitoso |
| PRE-07 | Revisar el recurso de salida | technicianId puede ser null; anomalyId, failure, cause, actionTaken y downtimeMinutes son null |

## Distinciones del contrato

La fábrica preventiva recibe un nombre de responsable, sin exigir un principal IAM. Un recurso existente puede contener technicianId; se preserva si existe. La construcción directa del agregado preventivo rechaza un objeto CorrectiveMaintenanceDetails. El ensamblador interpreta recursos por su tipo y no es un validador del backend.

MaintenanceDateTime rechaza entradas inválidas y protege su Date con copias. El dominio actual no impide fechas futuras de mantenimiento y la vista preventiva solo exige una fecha; no añadir una regla distinta al comprobar este flujo.

## Evidencia

Automatizadas y ejecutadas: `preventive-record.test.js`, `technician-reference.test.js`, `anomaly-and-maintenance-date.test.js`, `preventive-payload.test.js`, `unknown-machine-no-write.test.js`, `server-assigned-write-identities.test.js` y `loading-retry-and-operation-errors.test.js` dentro de `tests/maintenance-purchase/`.

Los pasos de navegador PRE-01 a PRE-07 son propuestos, pendientes de ejecución manual. Revisar el estado y el mensaje de cada campo en ambos idiomas antes de darlos por aceptados visualmente.

Fuentes: [formulario](../../src/asset-maintenance-management/presentation/views/maintenance-record-form.vue), [agregado](../../src/asset-maintenance-management/domain/model/maintenance-record.entity.js) y [ensamblador](../../src/asset-maintenance-management/infrastructure/assemblers/maintenance-record.assembler.js).
