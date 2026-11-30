# Validación de calidad, merma y reportes

| Área | Código verificado | Prueba |
| --- | --- | --- |
| Reglas de evaluación | src/quality-yield-control/domain/model | tests/quality-domain.test.js |
| Pesos, fechas y porcentaje de merma | src/quality-yield-control/domain/model/waste-record.entity.js | tests/waste-domain.test.js |
| Recursos y referencias de producción | src/quality-yield-control/infrastructure/assemblers | tests/quality-assemblers.test.js |
| Cargas y registros de calidad y merma | src/quality-yield-control/application/quality.store.js | tests/quality-store.test.js |
| Consultas y generación de reportes | src/reporting-and-analytics/application/report.store.js | tests/reporting-store.test.js |

La ejecución automatizada cubrió 30 escenarios nuevos. npm test terminó con 150 pruebas aprobadas. El transporte simulado evita escrituras de prueba en la API real. En la rama actual, después de guardar un reporte se recarga el listado y se conserva el resumen consultado.

Verificaciones manuales pendientes en QA.

- [Evaluaciones de calidad](quality-assessments.md)
- [Registros de merma](waste-records.md)
- [Generación de reportes](report-generation.md)
- [Exportación CSV](report-trend-csv.md)
