# Verificación de la exportación CSV de tendencias

Estado: verificación manual pendiente hasta integrar la ruta de reportes en QA.

1. Consultar un período de prueba con 3 registros y 48,5 kg el 1 de noviembre de 2026, y 2 registros y 26,5 kg el día siguiente.
2. Seleccionar Exportar tendencias CSV. Esperado: se descarga el archivo mostrado en el ejemplo.
3. Abrir el CSV como texto antes de validarlo en una hoja de cálculo. Confirmar dos filas de datos, fechas ISO, pesos en kilogramos, punto decimal y ausencia de filas fuera del período.
4. Repetir con una consulta sin tendencias. Esperado: el archivo contiene solo el encabezado.

Archivo esperado, molinex-trends.csv.

~~~csv
Date,Records,Processed kilograms
2026-11-01,3,48.5
2026-11-02,2,26.5
~~~
