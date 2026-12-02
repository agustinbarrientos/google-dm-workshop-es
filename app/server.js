// The server of the workshop. It serves the page, saves the building and calls Gemini.
// The Gemini API key stays on this side. The browser never gets it.
import express from 'express';
import { readFile, writeFile } from 'node:fs/promises';
import { decide } from '../workshop/cloud-model.js';
import { numbered } from './page/floors.js';
import { hasCode } from './page/written.js';

/** The file the Settings column saves: the floors and each model's threshold. */
const SETTINGS_FILE = 'settings.json';

/** The longest phrase the server sends to Gemini, in characters. */
const PHRASE_MAX = 300;

/**
 * Reads the Gemini API key.
 * The key comes from the .env file. The server reads that file again until the key is there. Adding the key needs no restart.
 *
 * @returns The key, or undefined while there is none.
 */
function apiKey() {
	if ( !process.env.GEMINI_API_KEY ) {
		// loadEnvFile() keeps a variable that already exists. An empty key from an earlier read has to go first.
		delete process.env.GEMINI_API_KEY;

		try {
			process.loadEnvFile();
		} catch {
			// There is no .env file yet.
		}
	}

	return process.env.GEMINI_API_KEY;
}

const app = express();

app.use( express.json() );
app.use( express.static( 'app/page' ) );
// The page loads the code you write from the workshop folder.
app.use( '/workshop', express.static( 'workshop' ) );
// lit-html draws the page. The browser loads it from node_modules.
app.use( '/lit-html', express.static( 'node_modules/lit-html' ) );

// Tells the page whether Gemini has a key and whether decide() in workshop/cloud-model.js has code.
// The server restarts when that file changes. The answer is then about the file as it is now.
app.get( '/api/status', ( request, response ) => {
	response.json( { key: Boolean( apiKey() ), written: hasCode( decide ) } );
} );

app.get( '/api/settings', async ( request, response ) => {
	response.type( 'json' ).send( await readFile( SETTINGS_FILE ) );
} );

app.put( '/api/settings', async ( request, response ) => {
	await writeFile( SETTINGS_FILE, `${JSON.stringify( request.body, null, '\t' )}\n` );
	response.sendStatus( 204 );
} );

// The page sends the phrase alone. The floors come from the saved building.
app.post( '/api/decide', async ( request, response ) => {
	const phrase = String( request.body.phrase ?? '' ).slice( 0, PHRASE_MAX );
	const { floors } = JSON.parse( await readFile( SETTINGS_FILE, 'utf8' ) );

	apiKey();

	try {
		response.json( await decide( phrase, numbered( floors ) ) ?? null );
	} catch ( error ) {
		response.status( 502 ).json( { error: error.message } );
	}
} );

const port = process.env.PORT ?? 3000;

// The server only answers this computer.
app.listen( port, '127.0.0.1', ( error ) => {
	if ( error ) {
		console.error( `El puerto ${port} ya está en uso. Cerrá el otro programa o elegí otro puerto con la variable PORT.` );
		process.exit( 1 );
	}

	console.log( `El ascensor está en http://localhost:${port}` );
} );
