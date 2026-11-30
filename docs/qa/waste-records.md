# Aceptación de registros de merma

Estado: cálculos, recursos y store comprobados con pruebas automatizadas. Pasos de interfaz pendientes en QA.

1. Elegir un proceso de prueba con peso procesado de 1 tonelada métrica y registrar 25 kg de merma. Esperado: 2,5 % y ambas unidades preservadas.
2. Usar una base de 3 kg y una merma de 2 kg. Esperado: 66,67 % con redondeo a dos decimales.
3. Intentar registrar 1001 kg sobre una base de 1 tonelada métrica, o indicar una cantidad de cero. Esperado: el formulario rechaza el registro y la lista conserva su tamaño.
4. En una prueba de dominio o de recurso, omitir la base de peso. Esperado: la cantidad permanece disponible y el porcentaje es nulo.
