# Registro pagado recuperado y acceso por suscripción

Comprobación del bloque 13 de Brayan realizada el 30 de noviembre de 2026.

## Versión y alcance

La base de `develop` fue `d988285`. La feature `frontend-integration-evidence` incorpora por avance rápido el commit `233a580` de `feature/role-plan-navigation` como dependencia de acceso. Fabricio debe integrar primero navegación y después evidencia. Las dos ramas permanecen compartidas.

La prueba [paid-registration-access.test.js](../../tests/paid-registration-access.test.js) ejecuta los stores de compra, IAM y suscripción, los adaptadores Axios, los assemblers, el interceptor y el guard efectivos del frontend. El transporte es una fixture en memoria con datos ficticios y contadores de escrituras simuladas.

Los escenarios independientes de recuperación ya documentados en [purchase-recovery-acceptance.md](purchase-recovery-acceptance.md) permanecen vigentes. Estos casos añaden el recorrido entre recuperación, registro, login y autorización por plan.

## Casos nuevos

| Caso | Resultado comprobado con transporte simulado |
| --- | --- |
| Registro recuperado y login | La recuperación permite registrar una vez, se elimina tras éxito, el visitante continúa sin sesión hasta iniciar sesión y el guard permite únicamente los beneficios confirmados. |
| Interrupción anterior a la escritura | Un rechazo 503 conserva la recuperación. Otra instancia de Pinia puede reintentar y completar el recorrido. La fixture registra un usuario y un molino. |
| Pago pendiente en revalidación | Una respuesta inicial PAID seguida de PENDING_PAYMENT impide el POST de registro y conserva la recuperación. El visitante continúa sin acceso autenticado. |
| Clave privada incorrecta | El rechazo de consulta conserva la recuperación anterior y deja sin crear identidad ni consultar beneficios autenticados. |
| Respuesta de registro perdida | La fixture simula que la escritura ocurrió y perdió su respuesta. Si la siguiente consulta indica ACTIVE, el frontend evita otro POST y permite iniciar sesión con la cuenta simulada existente. |
| Suscripción suspendida | Una cuenta recién registrada conserva perfil y sesión, mientras el guard deniega el módulo operativo. |
| Credenciales incorrectas | Un login fallido después del registro mantiene al visitante sin sesión y sin consulta de beneficios. |
| Sesión revocada | Un 401 al consultar beneficios cierra la sesión, limpia el token y elimina el acceso cacheado. |

Las claves de recuperación viajan en cabeceras. Se comprueba que las contraseñas no quedan en sessionStorage ni localStorage. Los contadores de usuarios y molinos pertenecen a la fixture. La ausencia de duplicados en MySQL requiere la validación real pendiente.

## Comandos y resultados

Ejecutados desde la raíz del frontend con Node.js `v24.20.0` y las dependencias ya instaladas.

```powershell
node --test tests/paid-registration-access.test.js
node --test tests/subscription-guard.test.js tests/subscription-store.test.js
npm test
npm run build
```

| Ejecución | Pruebas | Aprobadas | Fallos | Omitidas |
| --- | ---: | ---: | ---: | ---: |
| Base anterior a estos dos bloques | 233 | 233 | 0 | 0 |
| Guard y store de suscripción | 28 | 28 | 0 | 0 |
| Suite tras el bloque 08 | 255 | 255 | 0 | 0 |
| Registro recuperado y acceso | 8 | 8 | 0 | 0 |
| Suite conjunta de ambos bloques | 263 | 263 | 0 | 0 |

El bloque 08 añade 22 pruebas y el bloque 13 añade 8. Las seis pruebas existentes del store están incluidas en la ejecución de 28.

Los dos builds de los bloques 08 y 13 terminaron correctamente. Vite advirtió sobre chunks mayores de 500 kB después de minificar. Ese aviso queda pendiente del trabajo de optimización correspondiente.

## Contratos contrastados

La referencia es la copia local C# en `Molinex-Web-Local/web/backend`. Se consultaron estos archivos sin modificarlos.

| Archivo relativo al backend | SHA256 |
| --- | --- |
| IdentityAndAccessManagement/Infrastructure/Pipeline/Middleware/Attributes/AuthorizeAttribute.cs | `f18033b234c6af139d8787c566a76e06c187abac9b44e884bfe179e62b102594` |
| CommercialEngagement/Application/Internal/QueryServices/SubscriptionAccessFacade.cs | `51519bf70034ea643b2e8ae56e714648d4b75f73f99408b7176158ff010f1ec9` |
| IdentityAndAccessManagement/Application/Internal/CommandServices/PaidAdministratorCommandService.cs | `99e01f0a9d1a5872b89a23c2ebcb0b0b1da72f83de5d4a198421073255a61ada` |

El contrato de suscripción expone `state`, `planCode`, `activeUntil` y `features`. Los beneficios de módulos son `PRODUCTION`, `QUALITY`, `ASSETS`, `OPERATIONAL` y `REPORTS`. El guard exige la confirmación ACTIVE y el beneficio del módulo además del permiso de rol existente.

Estos hashes identifican los contratos consultados. La prueba utiliza transporte simulado, por lo que falta identificar y ejecutar el artefacto del backend que se utilizará en la validación HTTP conjunta.

## Comprobación HTTP local y pago pendiente

Se intentó GET `http://127.0.0.1:5080/openapi/v1.json`. La conexión falló y no hubo respuesta HTTP. El puerto coincide con `Properties/launchSettings.json` de la copia local. Su carpeta `privado/config.json`, mencionada en las instrucciones de arranque, está ausente.

El último estado documentado de la segunda compra es PENDING_PAYMENT. Su estado actual no pudo consultarse. Quedan pendientes el pago sandbox autorizado, el webhook, el registro posterior, el login real y el aislamiento entre molinos.

Para cerrar esa evidencia se necesita el backend local operativo, su configuración privada y la recuperación de la compra. Se deberá consultar su estado con la clave por cabecera, registrar fecha y versión y continuar según la respuesta real. Un estado PAID o ACTIVE de la fixture no acredita el pago de esa compra.

## Integración pendiente del equipo

- Fabricio coordina la integración de las dos features y la configuración de API real.
- Luisa y Antony registran sus rutas de reportes y monitoreo.
- Giovanni conecta el menú y completa su evidencia de navegación.
- La revisión de navegador, el pago real de sandbox y las escrituras de negocio por HTTP siguen pendientes.
