// Las reglas del ascensor. El modelo elige un piso. Si el ascensor va o no depende de estas reglas.

/**
 * Aplica las reglas del ascensor a la respuesta de un modelo.
 *
 * @param answer - Lo que respondió el modelo: { id, label, confidence, probabilities }.
 * @param allFloors - Todos los pisos del edificio: [ { id, number, name, description, closed } ].
 * @param threshold - Qué tan seguro tiene que estar el modelo, de 0 a 1.
 * @returns El piso al que va el ascensor, o nada cuando se queda donde está.
 */
export function plan( answer, allFloors, threshold ) {
	// El modelo responde con el id de un piso en `label`, como 'piso_3'. find() devuelve el piso que tiene ese id.
	const pickedFloor = allFloors.find( ( floor ) => floor.id === answer.label );

	// El modelo no está suficientemente seguro. El ascensor se queda.
	if ( answer.confidence < threshold ) {
		return;
	}

	// El piso está cerrado. El ascensor se queda.
	if ( pickedFloor.closed ) {
		return;
	}

	// El ascensor va al piso que eligió el modelo.
	return pickedFloor;
}
