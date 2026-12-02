// The page has one state object, an update() that draws the screen from it and handlers that only change the state.
import { render } from 'lit-html';
import { MAX_FLOORS, numbered } from './floors.js';
import { ask, canAnswer, localStatus, localWritten, MODELS } from './models.js';
import { plan } from '/workshop/rules.js';
import { holdToTalk } from './talk.js';
import { view } from './view.js';

/** How often the page checks whether each model is ready, in milliseconds. */
const CHECK_MS = 3000;

/** How long the doors take to close and how long the car takes for one floor, in milliseconds. styles.css uses the same times. */
const DOORS_MS = 280;
const FLOOR_MS = 480;

/** The narrowest each column gets, in pixels. styles.css uses the same widths. */
const MIN_WIDTH = { settings: 260, console: 280, building: 360 };

/** How far an arrow key moves the border of a column, in pixels. */
const KEY_STEP = 16;

/**
 * Reads the widths the browser kept from the last visit.
 *
 * @returns The widths, or null when there are none or the browser cannot read them.
 */
function savedWidths() {
	try {
		return JSON.parse( localStorage.getItem( 'widths' ) );
	} catch {
		return null;
	}
}

/**
 * Finds out whether the rules in workshop/rules.js keep the elevator where it is when the model is not sure enough.
 * plan() gets a made-up answer with no confidence, a threshold of 1 and one open floor. Rules that check the threshold give no floor back.
 * The page shows the threshold on the floors only then. Rules that fail on the made-up answer count as rules without it.
 *
 * @returns True when the rules use the threshold.
 */
function rulesUseThreshold() {
	const floors = [ { id: 'test', number: 1, name: '', description: '', closed: false } ];

	try {
		return plan( { id: 'test', label: 'test', confidence: 0, probabilities: { test: 0 } }, floors, 1 ) === undefined;
	} catch {
		return false;
	}
}

const state = {
	// What settings.json holds: the floors, bottom first, and each model's threshold.
	settings: await ( await fetch( '/api/settings' ) ).json(),
	// Whether each model can answer. `local` is Chrome's word for it. `cloud` is true once the server has a key.
	ready: { local: 'missing', cloud: false },
	// Whether each model's decide() has code. A model whose decide() is empty can be picked. Its phrases then show the error in the Console.
	written: { local: localWritten, cloud: false },
	// The model the person picked. The first ready model answers until then.
	picked: null,
	// The floor the car is on, counted from 0 at the street, and how many floors its last trip covered.
	at: 0,
	trip: 0,
	// The floor on the car's display, counted from 0 at the street. It counts floor by floor during a trip.
	shown: 0,
	// The way the car travels, 'up' or 'down'. It is null while the car waits at a floor.
	heading: null,
	// True while the car travels. Its doors stay closed until it arrives.
	moving: false,
	phrase: '',
	busy: false,
	// The last answer. The building shows it as a percentage on every floor.
	answer: null,
	// Whether the rules use the threshold. The building shows its mark on the floors only then.
	usesThreshold: rulesUseThreshold(),
	// The Console's entries, newest first.
	log: [],
	talk: { status: 'unsupported', hearing: '', note: '' },
	// The widths of the Settings column and of the building, in pixels. The Console takes the rest. The browser keeps them for the next visit.
	widths: { settings: 340, building: 520, ...savedWidths() },
	// How far the pointer was from the border it grabbed, in pixels.
	grip: 0,
	// The floors that wait for a yes before they replace the ones the building has.
	pending: null,
};

/**
 * Finds the model that answers the next phrase.
 *
 * @returns The picked model while it is ready, the first ready model otherwise, or null.
 */
function currentModel() {
	const ready = Object.keys( MODELS ).filter( ( id ) => canAnswer( id, state.ready ) );

	return ready.includes( state.picked ) ? state.picked : ready[ 0 ] ?? null;
}

function update() {
	render( view( { ...state, current: currentModel() }, actions ), document.querySelector( '#app' ) );
}

// The last save. Gemini reads the building from settings.json. A phrase waits for this save before it goes out.
let saved = Promise.resolve();

function save() {
	saved = fetch( '/api/settings', {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify( state.settings ),
	} );
}

/**
 * Saves and redraws after a floor was added, removed, moved or replaced.
 * The last answer goes away. Its percentages belong to the floors as they were.
 */
function floorsChanged() {
	state.answer = null;
	save();
	update();
}

/**
 * Sends the car to the first floor after the building gained or lost floors.
 * The floor the car was on can be another floor now, or it can be gone.
 */
function backToFirstFloor() {
	const top = state.settings.floors.length - 1;

	// A car above the new top floor starts its trip from the top.
	state.at = Math.min( state.at, top );
	state.shown = Math.min( state.shown, top );

	if ( state.at !== 0 ) {
		travel( 0 );
	}
}

/**
 * Puts other floors between the entrance and the terrace.
 *
 * @param middle - The floors to put there, bottom first.
 */
function putFloors( middle ) {
	const { floors } = state.settings;

	floors.splice( 1, floors.length - 2, ...middle );
	backToFirstFloor();
	floorsChanged();
}

/**
 * Replaces the floors between the entrance and the terrace.
 * A building that already has floors there shows the question first.
 *
 * @param middle - The floors to put there, bottom first.
 */
function offerFloors( middle ) {
	if ( state.settings.floors.length === 2 ) {
		putFloors( middle );
		return;
	}

	const question = document.querySelector( '.ask' );

	state.pending = middle;
	// A dialog keeps the answer of the last time it closed. Cancelar has no value and would count as that answer.
	question.returnValue = '';
	question.showModal();
}

/**
 * Measures the width a column would have with its border at a place on the screen.
 * The border of Settings is on its right. The border of the building is on its left.
 *
 * @param column - 'settings' or 'building'.
 * @param x - The place, in pixels from the left of the window.
 * @returns The width, in pixels.
 */
function widthAt( column, x ) {
	const box = document.querySelector( `.${column}` ).getBoundingClientRect();

	return column === 'settings' ? x - box.left : box.right - x;
}

/**
 * Gives a column a width, redraws and saves the widths of both columns.
 * The column never gets narrower than MIN_WIDTH and never takes more than the Console can give.
 *
 * @param column - 'settings' or 'building'.
 * @param width - The width, in pixels.
 */
function setWidth( column, width ) {
	const spare = document.querySelector( '.console' ).offsetWidth - MIN_WIDTH.console;

	// Both widths start from the widths on screen. A window too narrow for the saved widths shrinks both columns.
	state.widths = { settings: document.querySelector( '.settings' ).offsetWidth, building: document.querySelector( '.building' ).offsetWidth };
	state.widths[ column ] = Math.round( Math.max( MIN_WIDTH[ column ], Math.min( width, state.widths[ column ] + spare ) ) );
	update();

	try {
		localStorage.setItem( 'widths', JSON.stringify( state.widths ) );
	} catch {
		// The browser blocks site data. The widths last until the page reloads.
	}
}

/**
 * Sends a phrase to the current model, lets the rules decide and moves the car.
 *
 * @param text - What the person typed or said.
 */
async function say( text ) {
	const phrase = text.trim();
	const model = currentModel();

	if ( phrase === '' || state.busy || model === null ) {
		return;
	}

	const floors = numbered( state.settings.floors );
	// The entry keeps the name every floor has now. The Console still shows it after a floor gets another name.
	const entry = { phrase, model, names: new Map( floors.map( ( floor ) => [ floor.id, floor.name ] ) ) };
	const started = performance.now();

	state.busy = true;
	state.phrase = '';
	update();

	try {
		await saved;
		entry.answer = await ask( model, phrase, floors );
		entry.ms = Math.round( performance.now() - started );

		if ( !entry.answer ) {
			throw new Error( `decide() no devolvió nada. Escribila en ${MODELS[ model ].file}.` );
		}

		const floor = plan( entry.answer, floors, state.settings.thresholds[ model ] );

		state.answer = entry.answer;

		// The car moves when the rules give a floor and the car is not there yet.
		if ( floor && floor.number - 1 !== state.at ) {
			travel( floor.number - 1 );
		}
	} catch ( error ) {
		entry.ms ??= Math.round( performance.now() - started );
		entry.error = error.message;
	}

	state.busy = false;
	state.log.unshift( entry );
	update();
	showCar();
}

// The timers of a trip. One opens the doors once the car arrives. The other counts the floors on the car's display.
let arrival;
let counter;

/**
 * Sends the car to a floor. The doors close, the car travels and the doors open again.
 *
 * @param to - The floor to go to, counted from 0 at the street.
 */
function travel( to ) {
	state.heading = to > state.at ? 'up' : 'down';
	state.trip = Math.abs( to - state.at );
	state.at = to;
	state.moving = true;
	clearTimeout( arrival );
	clearTimeout( counter );
	// The display changes when the car is halfway to the next floor.
	counter = setTimeout( count, DOORS_MS + FLOOR_MS / 2 );
	arrival = setTimeout( () => {
		state.moving = false;
		state.heading = null;
		state.shown = state.at;
		update();
	}, DOORS_MS + state.trip * FLOOR_MS );
}

/**
 * Moves the car's display one floor closer to the floor the car goes to.
 * It runs again for every floor of the trip.
 */
function count() {
	if ( state.shown !== state.at ) {
		state.shown += Math.sign( state.at - state.shown );
		update();
		counter = setTimeout( count, FLOOR_MS );
	}
}

/**
 * Scrolls a building taller than the screen to the floor the car is on.
 */
function showCar() {
	document.querySelector( '.floor[data-here]' )?.scrollIntoView( { block: 'nearest', behavior: 'smooth' } );
}

/**
 * Finds out whether each model is ready.
 * It runs again every few seconds. A model that finished downloading or a key that was just added shows up that way.
 */
async function check() {
	try {
		const [ local, status ] = await Promise.all( [
			localStatus(),
			fetch( '/api/status' ).then( ( response ) => response.json() ),
		] );

		state.ready = { local, cloud: status.key };
		state.written = { local: localWritten, cloud: status.written };
		update();
	} catch {
		// The server restarts when a file changes. The next check finds it again.
	}
}

const actions = {
	type( event ) {
		state.phrase = event.target.value;
	},

	submit( event ) {
		event.preventDefault();
		say( state.phrase );
	},

	pick( model ) {
		state.picked = model;
		state.answer = null;
		update();
	},

	setThreshold( event ) {
		state.settings.thresholds[ currentModel() ] = event.target.value / 100;
		update();
	},

	// A change in a text field updates the building at once. The save waits until the person leaves the field.
	edit( floor, field, value ) {
		floor[ field ] = value;
		state.answer = null;
		update();
	},

	save,

	setClosed( floor, closed ) {
		floor.closed = closed;
		save();
		update();
	},

	// A new floor goes right under the terrace.
	add() {
		const { floors } = state.settings;

		if ( floors.length < MAX_FLOORS ) {
			floors.splice( floors.length - 1, 0, { name: 'Piso nuevo', description: '', closed: false } );
			backToFirstFloor();
			floorsChanged();
		}
	},

	remove( floor ) {
		const { floors } = state.settings;

		floors.splice( floors.indexOf( floor ), 1 );
		backToFirstFloor();
		floorsChanged();
	},

	// Moves a floor one place up with 1, or one place down with -1.
	move( floor, step ) {
		const { floors } = state.settings;
		const from = floors.indexOf( floor );

		floors.splice( from, 1 );
		floors.splice( from + step, 0, floor );
		floorsChanged();

		// The browser drops the focus of a button that moves. The same button gets the focus back. The floor's name gets it once the button is disabled.
		const number = from + step + 1;
		const button = document.querySelector( `[aria-label="${step > 0 ? 'Subir' : 'Bajar'} el piso ${number}"]:enabled` );

		( button ?? document.querySelector( `[aria-label="Nombre del piso ${number}"]` ) ).focus();
	},

	// Fills the building with a ready-made one.
	fill( preset ) {
		offerFloors( preset.floors.map( ( { name, description } ) => ( { name, description, closed: false } ) ) );
	},

	// Takes out every floor between the entrance and the terrace.
	clear() {
		offerFloors( [] );
	},

	// The question closed. The floors change after a yes. Cancelar and Escape leave them as they are.
	answer( event ) {
		if ( event.target.returnValue === 'yes' ) {
			putFloors( state.pending );
		}

		state.pending = null;
	},

	// The border gets every move of the pointer until the person lets go.
	grab( column, event ) {
		event.target.setPointerCapture( event.pointerId );
		state.grip = widthAt( column, event.clientX ) - document.querySelector( `.${column}` ).offsetWidth;
	},

	drag( column, event ) {
		if ( event.target.hasPointerCapture( event.pointerId ) ) {
			setWidth( column, widthAt( column, event.clientX ) - state.grip );
		}
	},

	// The right arrow widens Settings. The left arrow widens the building.
	nudge( column, key ) {
		const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[ key ];

		if ( step ) {
			setWidth( column, document.querySelector( `.${column}` ).offsetWidth + ( column === 'settings' ? step : -step ) );
		}
	},

	clearLog() {
		state.log = [];
		update();
	},
};

holdToTalk( {
	canStart: () => !state.busy && state.pending === null,
	onChange( next ) {
		state.talk = next;
		update();
	},
	onText: say,
} );

update();
showCar();
check();
setInterval( check, CHECK_MS );
