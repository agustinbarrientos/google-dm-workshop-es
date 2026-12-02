// Gemini Decision 1, el modelo de decisión en la nube de Google.
// Este archivo se ejecuta en el servidor, donde está la llave de la API.
import { GoogleGenAI } from '@google/genai';

/**
 * Le envía una frase a Gemini y devuelve su respuesta.
 *
 * @param phrase - Lo que dijo la persona, como "Me duele una muela".
 * @param allFloors - Todos los pisos del edificio: [ { id, number, name, description, closed } ].
 * @returns La respuesta: { id, label, confidence, probabilities, tokens }.
 */
export async function decide( phrase, allFloors ) {
	// El cliente es el objeto que llama a Google con tu llave. Todavía no se envía nada.
	const gemini = new GoogleGenAI( {
		apiKey: process.env.GEMINI_API_KEY,
		// La Decisions API solo existe en la versión beta de la API de Google.
		apiVersion: 'v1beta',
	} );

	// create() le envía una petición a Google y espera la decisión.
	// Gemini no guarda nada entre una petición y otra. Cada petición lleva la frase, la pregunta y los pisos.
	const decision = await gemini.decisions.create( {
		model: 'gemini-decision-1',
		input: phrase,
		questions: {
			// El nombre de la pregunta. Gemini devuelve la respuesta con este nombre.
			destination: {
				// En una pregunta de tipo choice el modelo elige una opción.
				type: 'choice',
				// Lo que el modelo tiene que averiguar sobre la frase.
				instructions: 'Una persona sube al ascensor de un edificio y dice a dónde va. ¿A qué piso quiere ir?',
				// Cada piso es una opción, hecha con su id y el texto con el que el modelo compara la frase.
				criteria: Object.fromEntries( allFloors.map( ( floor ) => [
					floor.id,
					`Piso ${floor.number}, ${floor.name}. ${floor.description}`,
				] ) ),
			},
		},
	} );

	// Gemini da una respuesta por cada pregunta, con el nombre de la pregunta. A la opción que eligió le dice `choice`.
	const { choice, confidence, probabilities } = decision.answers.destination;

	// Los mismos cuatro campos que devuelve el modelo de Chrome, más los tokens.
	return {
		id: 'destination',
		label: choice,
		confidence,
		probabilities,
		// Google cobra por los tokens de entrada de cada llamada. La Consola los convierte en el precio de esta llamada.
		tokens: decision.usage.total_input_tokens,
	};
}
