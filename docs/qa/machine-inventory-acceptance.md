# Aceptación del inventario de maquinaria

Esta guía verifica el registro existente de maquinaria sin modificar reglas ni contratos. Los datos son ficticios. Las comprobaciones automatizadas se ejecutan con transporte Axios simulado; los pasos de navegador son casos propuestos y no se presentan como ejecutados.

## Preparación

En una instancia local de pruebas, usar un usuario autorizado para mantenimiento y un inventario controlado. Abrir `/assets/machinery` y después `/assets/machinery/new`. No usar datos de producción. Las solicitudes de las pruebas descritas abajo no alcanzan la API real.

Datos base: código `MOL-17`, nombre `Rice husker`, modelo `Fixture HR-10`, estado `OPERATIONAL`, fecha `2026-01-05T08:00:00-05:00`.

## Casos y resultados esperados

| Caso | Entrada y pasos | Resultado esperado |
| --- | --- | --- |
| INV-01 | Registrar ` mol-17 ` con los demás datos válidos | Código normalizado a `MOL-17`; el POST no asigna un id local; la respuesta del servidor identifica el elemento mostrado |
| INV-02 | Dejar código, nombre o modelo vacíos o con espacios | Mensaje del campo; no guardar un agregado válido con esos valores |
| INV-03 | Probar código de 30 caracteres y textos de 100; después exceder cada límite | Los límites inclusivos son válidos; el dominio rechaza el exceso; los controles restringen la entrada habitual |
| INV-04 | Cargar una máquina con `MOL-17` e intentar `mOl-17` | Duplicado detectado sin POST y sin añadir otra fila |
| INV-05 | Consultar los cuatro estados admitidos | Contar OPERATIONAL, REQUIRES_ATTENTION, UNDER_MAINTENANCE y OUT_OF_SERVICE; un estado desconocido no es válido |
| INV-06 | Simular fallo de inventario y reintentar con una respuesta vacía correcta | Error de carga y posterior recuperación; cero máquinas es un resultado cargado válido |
| INV-07 | Introducir una fecha futura en el formulario | La vista usa `notInFuture` y `max-date` para impedirla; el objeto de dominio por sí solo acepta una fecha futura válida |
| INV-08 | Recibir id numérico 77 y un nombre normalizado por el servidor | El store muestra id `77` y el nombre devuelto, sin mutar el borrador original |

## Evidencia y alcance

Casos automatizados ejecutados: normalización, límites, estados, identidad, fechas y aislamiento de Date, serialización, carga y duplicados sin escritura. Los archivos están en `tests/maintenance-purchase/machine-*.test.js`, `inventory-load-and-counts.test.js`, `duplicate-machine-no-write.test.js` y `server-assigned-write-identities.test.js`.

Ejecutar desde la raíz: `node --test "tests/maintenance-purchase/*.test.js"`. Los casos de navegador INV-01 a INV-08 siguen pendientes de ejecución manual. El rechazo de fechas futuras en la vista se verificó leyendo el código, no mediante interacción de navegador.

Fuentes revisadas: [formulario](../../src/asset-maintenance-management/presentation/views/machine-form.vue), [dominio](../../src/asset-maintenance-management/domain/model/machine.entity.js) y [store](../../src/asset-maintenance-management/application/maintenance.store.js).
