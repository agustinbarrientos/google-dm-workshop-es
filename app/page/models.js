// The two decision models of the workshop, with where each one runs, whether it is ready and how the page calls it.
import { decide as decideLocally } from '/workshop/local-model.js';
import { hasCode } from './written.js';

/**
 * The models, in the order the Settings column lists them.
 * `where` is the product that runs the model.
 * `logo` is the file with that product's logo.
 * `file` is where the model's decide() function is.
 */
export const MODELS = {
	local: { name: 'EmbeddingGemma', where: 'Google Chrome', logo: 'logos/chrome.svg', file: 'workshop/local-model.js' },
	cloud: { name: 'Gemini Decision 1', where: 'AI Studio', logo: 'logos/ai-studio.svg', file: 'workshop/cloud-model.js' },
};

/** Whether decide() in workshop/local-model.js has code. The page reads the file again when it loads. */
export const localWritten = hasCode( decideLocally );

/** What Gemini Decision 1 costs, in US dollars for one million input tokens. */
export const CLOUD_PRICE = 0.10;

/**
 * Says whether a model can take a phrase now.
 * The local model counts while Chrome still has to download it. The first phrase starts the download.
 *
 * @param id - 'local' or 'cloud'.
 * @param ready - What the page found out: { local, cloud }.
 * @returns True when the model can be picked.
 */
export function canAnswer( id, ready ) {
	return id === 'local' ? [ 'available', 'downloadable', 'downloading' ].includes( ready.local ) : ready.cloud;
}

/** The smallest question Chrome accepts, to find out whether its model can run here. */
const PROBE = {
	expectedInputs: [ { type: 'text', languages: [ 'es' ] } ],
	questions: [ {
		id: 'probe',
		type: 'choice',
		prompt: '¿A qué piso quiere ir?',
		options: [
			{ label: 'a', description: 'Entrada' },
			{ label: 'b', description: 'Terraza' },
		],
	} ],
};

/**
 * Finds out whether Chrome's decision model can run on this computer.
 *
 * @returns 'missing' when the browser has no Decisions API, or Chrome's own word: 'unavailable', 'downloadable', 'downloading' or 'available'.
 */
export async function localStatus() {
	if ( !( 'DecisionModel' in globalThis ) ) {
		return 'missing';
	}

	try {
		return await DecisionModel.availability( PROBE );
	} catch {
		return 'unavailable';
	}
}

/**
 * Sends a phrase to one of the two models and returns its answer.
 * The local model runs right here. The server calls Gemini with its key and the saved building.
 *
 * @param model - 'local' or 'cloud'.
 * @param phrase - What the person said.
 * @param floors - The floors of the building, with their numbers and ids.
 * @returns What the model's decide() function returned.
 */
export async function ask( model, phrase, floors ) {
	if ( model === 'local' ) {
		return decideLocally( phrase, floors );
	}

	const response = await fetch( '/api/decide', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify( { phrase } ),
	} );
	const answer = await response.json();

	if ( !response.ok ) {
		throw new Error( answer.error );
	}

	return answer;
}
