# Aceptación de evaluaciones de calidad

Estado: reglas de dominio, recursos y store comprobados con pruebas automatizadas. Pasos de interfaz pendientes en un ambiente de QA.

1. Abrir la sección Calidad con un perfil autorizado. Seleccionar un proceso de prueba vinculado a un lote.
2. Ingresar grano entero 70 % y grano quebrado 30 %, con rangos que incluyan esos valores, y una fecha válida. Guardar. Esperado: una evaluación con la identidad asignada por el servidor y asociada al proceso.
3. Repetir con valores 70 % y 31 %, un indicador duplicado o una medición fuera de su rango. Esperado: se muestra la validación y no aparece una evaluación nueva.
4. Simular un error al guardar y volver a intentar con el servicio disponible. Esperado: el error pertenece al registro de evaluación y el reintento exitoso agrega una sola evaluación.
