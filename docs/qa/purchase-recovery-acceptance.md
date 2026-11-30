# Comprobación de compra recuperación y registro

Esta guía valida el flujo existente con sessionStorage y transporte Axios simulados. No llama a Stripe, a un webhook ni al registro real de usuarios o molinos. Las claves y contraseñas de los tests son ficticias.

## Cobertura nueva respecto de la base

La base ya comprobaba almacenamiento de la clave, bloqueo de pago pendiente, no persistencia de contraseñas y reintento tras un error del servidor. Los ocho commits de esta feature amplían esa cobertura con recargas de Pinia, sustitución de recuperaciones previas, respuestas de otra compra, limpieza observada desde otra instancia, corrupción del almacenamiento, claves explícitas, caracteres reservados y operaciones pendientes concurrentes.

## Contrato conservado

| Acción | Ruta | Condición y resultado |
| --- | --- | --- |
| Iniciar checkout | POST /commercial/purchases | Enviar email y plan; recibir id, recoveryToken y checkoutUrl; guardar solo id y token como recuperación |
| Consultar estado | GET /commercial/purchases/{id-codificado} | Enviar X-Purchase-Token como cabecera; no incluir la clave en la URL |
| Registrar cuenta y molino | POST /iam/sign-up | Consultar de nuevo el estado y exigir PAID para el mismo id antes del POST; enviar X-Purchase-Token y los campos de registro existentes |

sessionStorage usa la clave `molinex-purchase-recovery`. Una clave explícita válida prevalece sobre la guardada. La clave guardada solo se reutiliza para el mismo id de compra. Un error de registro mantiene la recuperación para reintentar; el éxito la elimina.

## Casos automatizados ejecutados

| Caso | Comprobación nueva | Archivo en tests/maintenance-purchase/ |
| --- | --- | --- |
| PUR-01 | Restaurar una compra desde otra instancia y conservar la anterior si falla su reemplazo | checkout-recovery-reload.test.js |
| PUR-02 | Recuperar el estado tras recargar y rechazar respuestas con otro id | status-from-reloaded-recovery.test.js |
| PUR-03 | Limpiar recuperación para instancias nuevas y anteriores tras registro exitoso | registration-reloaded-cleanup.test.js |
| PUR-04 | Recuperar y reintentar después de conflicto de registro; impedir POST si falla la revalidación | registration-rejected-reload-retry.test.js |
| PUR-05 | Rechazar almacenamiento malformado o clave ausente sin solicitudes; caracterizar respaldo en memoria | malformed-recovery-no-request.test.js |
| PUR-06 | Dar prioridad a la clave explícita sin reemplazar la anterior si se rechaza | explicit-recovery-token-precedence.test.js |
| PUR-07 | Codificar identificadores reservados, preservar payloads y enviar la cabecera privada | purchase-api-encoded-contract.test.js |
| PUR-08 | Bloquear solicitudes duplicadas, respetar errores específicos y restablecer busy | purchase-request-busy-lifecycle.test.js |

Ejecutar desde la raíz:

```powershell
node --test "tests/maintenance-purchase/*.test.js"
npm test
npm run build
```

El helper [purchase-validation-harness.js](../../tests/support/purchase-validation-harness.js) instala un adaptador Axios que responde a todas las solicitudes, incluso las inesperadas. No existe una salida alternativa a red. Las pruebas mantienen src, dependencias, configuración y contratos sin cambios.

## Casos de navegador propuestos

1. En una instancia local de pruebas con API simulada, abrir planes como visitante y entrar a la compra. Comprobar la confirmación y la descarga privada de recuperación.
2. Recargar la página de retorno con el mismo id. Comprobar la consulta con la recuperación guardada y que PENDING_PAYMENT no muestra registro.
3. En otra sesión de navegador controlada sin almacenamiento previo, introducir un id ficticio y su clave ficticia. Verificar el error de clave incorrecta y el reintento correcto.
4. Simular PAID desde el transporte de pruebas. Completar datos ficticios de administrador y molino. Verificar redirección a sign-in con confirmación y limpieza de la recuperación.
5. Simular error de registro y comprobar que es posible reintentar sin comprar otra vez. Revisar ambos idiomas.

Estos cinco recorridos son propuestos y no fueron ejecutados en navegador en esta entrega. No se presenta un pago real ni una escritura real de negocio como evidencia.

## Comportamiento observado que debe conservarse visible

La fecha futura del estado de una máquina es aceptada por el dominio, mientras su formulario la restringe. Las fechas de mantenimiento no tienen esa prohibición en el dominio actual. Se documenta esta diferencia sin corregir producción ni ampliar este plan.

Fuente funcional: [store de compra](../../src/commercial-engagement/application/purchase.store.js), [adaptador](../../src/commercial-engagement/infrastructure/purchase-api.js) y [vista](../../src/commercial-engagement/presentation/views/purchase.vue). Guías relacionadas: [inventario](machine-inventory-acceptance.md), [preventivo](preventive-maintenance-acceptance.md), [correctivo](corrective-maintenance-acceptance.md) y [recursos](maintenance-resource-examples.md).
