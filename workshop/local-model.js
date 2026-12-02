// EmbeddingGemma, el modelo de decisión que se ejecuta en esta computadora, dentro de Chrome.
// Este archivo se ejecuta en el navegador. Nada de lo que dice la persona sale de la computadora.

// A Chrome le lleva un momento preparar el modelo para una lista de pisos. El mismo modelo responde todas las frases hasta que cambian los pisos.
let model;
// Los pisos para los que se hizo el modelo, como texto.
let modelFloors;

/**
 * Le envía una frase al modelo de decisión de Chrome y devuelve su respuesta.
 *
 * @param phrase - Lo que dijo la persona, como "Me duele una muela".
 * @param allFloors - Todos los pisos del edificio: [ { id, number, name, description, closed } ].
 * @returns La respuesta: { id, label, confidence, probabilities }.
 */
export async function decide( phrase, allFloors ) {
	// Un modelo se hace para una lista de pisos. Una lista que cambió necesita un modelo nuevo.
	if ( modelFloors !== JSON.stringify( allFloors ) ) {
		// El modelo de los pisos anteriores ya no hace falta. destroy() le deja a Chrome liberar su memoria.
		model?.destroy();

		// create() prepara un modelo para una pregunta. La pregunta tiene una opción por cada piso.
		model = await DecisionModel.create( {
			// Las frases llegan en español.
			expectedInputs: [ { type: 'text', languages: [ 'es' ] } ],
			questions: [
				{
					// El nombre de la pregunta. Chrome devuelve la respuesta con este nombre.
					id: 'destination',
					// En una pregunta de tipo choice el modelo elige una opción.
					type: 'choice',
					// Lo que el modelo tiene que averiguar sobre la frase.
					prompt: 'Una persona sube al ascensor de un edificio y dice a dónde va. ¿A qué piso quiere ir?',
					// Cada piso es una opción, hecha con su id y el texto con el que el modelo compara la frase.
					options: allFloors.map( ( floor ) => ( {
						label: floor.id,
						description: `Piso ${floor.number}, ${floor.name}. ${floor.description}`,
					} ) ),
				},
			],
		} );

		// La próxima llamada compara sus pisos con este texto.
		modelFloors = JSON.stringify( allFloors );
	}

	// decide() hace la pregunta sobre esta frase. Chrome da una respuesta por cada pregunta, con el id de la pregunta.
	const answers = await model.decide( phrase );
	const { id, label, confidence, probabilities } = answers.destination;

	// La página y las reglas usan estos cuatro campos.
	return {
		id,
		label,
		confidence,
		probabilities,
	};
}
