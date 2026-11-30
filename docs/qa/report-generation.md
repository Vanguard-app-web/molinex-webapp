# Aceptación de generación de reportes

Estado: store comprobado con Axios simulado. Prueba de interfaz y API pendiente hasta integrar la ruta de reportes en QA.

1. Preparar datos de un molino de prueba con dos registros que sumen 75 kg dentro del rango consultado. Incluir también un registro fuera del rango.
2. Consultar las dos fechas en la vista Reportes. Esperado: dos registros, 75 kg y tendencias agrupadas por día en el intervalo.
3. Guardar el reporte. Esperado: la solicitud usa el rango elegido y se actualiza la lista de reportes con la identidad de la API.
4. Simular un rechazo del guardado. Esperado: se muestra el mensaje de error, no se agrega un reporte y se vuelve a habilitar la acción.
