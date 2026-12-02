// The screen, drawn from the state. It has the Settings column, the Console column, the building and a question.
import { html, nothing } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { repeat } from 'lit-html/directives/repeat.js';
import { DESCRIPTION_MAX, MAX_FLOORS, NAME_MAX, numbered } from './floors.js';
import { canAnswer, CLOUD_PRICE, MODELS } from './models.js';
import { PRESETS } from './presets.js';

const ICONS = {
	send: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`,
	up: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>`,
	down: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`,
	remove: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
	add: html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
	// An arrow head made of five dots, like the one on an elevator's LED panel. It points up.
	heading: html`<svg viewBox="0 0 5 3" aria-hidden="true"><circle cx="2.5" cy="0.5" r="0.42"/><circle cx="1.5" cy="1.5" r="0.42"/><circle cx="3.5" cy="1.5" r="0.42"/><circle cx="0.5" cy="2.5" r="0.42"/><circle cx="4.5" cy="2.5" r="0.42"/></svg>`,
};

/**
 * The icon of every building that "Llenalo por mí" offers.
 * Each key is the `icon` of a building in presets.js.
 * They are filled shapes from Font Awesome Pro 7.3.1 by @fontawesome, https://fontawesome.com/license (Commercial License), Copyright 2026 Fonticons, Inc.
 */
const PRESET_ICONS = {
	hospital: html`<svg class="filled" viewBox="0 0 640 640" aria-hidden="true"><path d="M384 144C392.8 144 400 151.2 400 160L400 420.1C386.4 431.3 376.2 446.6 371.3 464L268.7 464C258.3 427.1 224.3 400 184 400C143.7 400 109.8 427.1 99.3 464L96 464C87.2 464 80 456.8 80 448L80 160C80 151.2 87.2 144 96 144L384 144zM96 512L99.3 512C109.7 548.9 143.7 576 184 576C224.3 576 258.2 548.9 268.7 512L371.3 512C381.7 548.9 415.7 576 456 576C496.3 576 530.2 548.9 540.7 512L544 512C579.3 512 608 483.3 608 448L608 296.6C608 279.6 601.3 263.3 589.3 251.3L548.7 210.7C536.7 198.7 520.4 192 503.4 192L448 192L448 160C448 124.7 419.3 96 384 96L96 96C60.7 96 32 124.7 32 160L32 448C32 483.3 60.7 512 96 512zM448 240L503.4 240C507.6 240 511.7 241.7 514.7 244.7L555.3 285.3C558.3 288.3 560 292.4 560 296.6L560 320L448 320L448 240zM448 400.4L448 368L560 368L560 448C560 456.8 552.8 464 544 464L540.7 464C530.3 427.1 496.3 400 456 400C453.3 400 450.6 400.1 448 400.4zM144 488C144 465.9 161.9 448 184 448C206.1 448 224 465.9 224 488C224 510.1 206.1 528 184 528C161.9 528 144 510.1 144 488zM416 488C416 465.9 433.9 448 456 448C478.1 448 496 465.9 496 488C496 510.1 478.1 528 456 528C433.9 528 416 510.1 416 488zM208 200L208 240L168 240C159.2 240 152 247.2 152 256L152 288C152 296.8 159.2 304 168 304L208 304L208 344C208 352.8 215.2 360 224 360L256 360C264.8 360 272 352.8 272 344L272 304L312 304C320.8 304 328 296.8 328 288L328 256C328 247.2 320.8 240 312 240L272 240L272 200C272 191.2 264.8 184 256 184L224 184C215.2 184 208 191.2 208 200z"/></svg>`,
	mall: html`<svg class="filled" viewBox="0 0 640 640" aria-hidden="true"><path d="M0 72C0 58.7 10.7 48 24 48L69.3 48C96.4 48 119.6 67.4 124.4 94L124.8 96L524.7 96C549.8 96 568.7 118.9 564 143.6L537.6 280.6C529.6 322 493.4 352 451.2 352L171.4 352L176.5 380.3C178.6 391.7 188.5 400 200.1 400L456 400C469.3 400 480 410.7 480 424C480 437.3 469.3 448 456 448L200.1 448C165.3 448 135.5 423.1 129.3 388.9L77.2 102.6C76.5 98.8 73.2 96 69.3 96L24 96C10.7 96 0 85.3 0 72zM162.6 304L451.2 304C470.4 304 486.9 290.4 490.5 271.6L514.9 144L133.5 144L162.6 304zM208 480C234.5 480 256 501.5 256 528C256 554.5 234.5 576 208 576C181.5 576 160 554.5 160 528C160 501.5 181.5 480 208 480zM432 480C458.5 480 480 501.5 480 528C480 554.5 458.5 576 432 576C405.5 576 384 554.5 384 528C384 501.5 405.5 480 432 480z"/></svg>`,
	offices: html`<svg class="filled" viewBox="0 0 640 640" aria-hidden="true"><path d="M256 120L256 160L384 160L384 120C384 115.6 380.4 112 376 112L264 112C259.6 112 256 115.6 256 120zM208 160L208 120C208 89.1 233.1 64 264 64L376 64C406.9 64 432 89.1 432 120L432 160L512 160C547.3 160 576 188.7 576 224L576 480C576 515.3 547.3 544 512 544L128 544C92.7 544 64 515.3 64 480L64 224C64 188.7 92.7 160 128 160L208 160zM112 368L112 480C112 488.8 119.2 496 128 496L512 496C520.8 496 528 488.8 528 480L528 368L384 368L384 384C384 401.7 369.7 416 352 416L288 416C270.3 416 256 401.7 256 384L256 368L112 368zM256 320L528 320L528 224C528 215.2 520.8 208 512 208L128 208C119.2 208 112 215.2 112 224L112 320L256 320z"/></svg>`,
};

/** The tag of the Settings column for each state that localStatus() returns. */
const LOCAL_STATUS = {
	missing: 'Falta activar la Decisions API',
	unavailable: 'No disponible en esta computadora',
	downloadable: 'Se descarga con tu primera frase',
	downloading: 'Descargando el modelo',
	available: 'Listo',
};

const percent = ( probability ) => Math.round( probability * 100 );

/**
 * The border of a column. A drag or an arrow key on it changes the column's width.
 */
function resizerView( column, label, state, actions ) {
	return html`
		<div
			class="resizer"
			role="separator"
			aria-orientation="vertical"
			aria-label=${label}
			aria-valuemin="0"
			aria-valuemax=${innerWidth}
			aria-valuenow=${state.widths[ column ]}
			tabindex="0"
			@pointerdown=${( event ) => actions.grab( column, event )}
			@pointermove=${( event ) => actions.drag( column, event )}
			@keydown=${( event ) => actions.nudge( column, event.key )}
		></div>`;
}

/**
 * One model of the Settings column.
 * Its tag says what the model still needs before it can answer.
 * The line under the name and the tag shows the product that runs the model.
 */
function modelView( id, state, actions ) {
	const ready = canAnswer( id, state.ready );
	const found = id === 'local' ? LOCAL_STATUS[ state.ready.local ]
		: state.ready.cloud ? 'Listo'
		: 'Falta GEMINI_API_KEY en .env';
	// A model that works still needs its decide(). The tag says Listo only when both are there.
	const empty = found === 'Listo' && !state.written[ id ];
	const status = empty ? 'decide() está vacía' : found;

	return html`
		<label class="model" ?data-ready=${ready}>
			<input type="radio" name="model" .checked=${state.current === id} ?disabled=${!ready} @change=${() => actions.pick( id )}>
			<span class="model-head">
				<span class="model-name">${MODELS[ id ].name}</span>
				<span class="tag" data-tone=${ready && !empty ? 'go' : 'stay'}>${status}</span>
			</span>
			<span class="model-where"><img src=${MODELS[ id ].logo} alt="">${MODELS[ id ].where}</span>
		</label>`;
}

/**
 * One floor of the Settings column, with its name, its description and whether it is closed.
 * The entrance and the terrace stay in their places. The floors between them can move or go away.
 */
function editorView( floor, floors, actions ) {
	const index = floors.indexOf( floor );
	const top = floors.length - 1;
	const fixed = index === 0 || index === top;

	return html`
		<li class="editor-floor">
			<div class="editor-top">
				<span class="editor-number">${index + 1}</span>
				<input
					class="editor-name"
					type="text"
					aria-label="Nombre del piso ${index + 1}"
					placeholder="Nombre"
					maxlength=${NAME_MAX}
					.value=${floor.name}
					@input=${( event ) => actions.edit( floor, 'name', event.target.value )}
					@change=${actions.save}
				>
				${fixed ? nothing : html`
					<button class="icon" type="button" aria-label="Subir el piso ${index + 1}" ?disabled=${index === top - 1} @click=${() => actions.move( floor, 1 )}>${ICONS.up}</button>
					<button class="icon" type="button" aria-label="Bajar el piso ${index + 1}" ?disabled=${index === 1} @click=${() => actions.move( floor, -1 )}>${ICONS.down}</button>
					<button class="icon" type="button" aria-label="Quitar el piso ${index + 1}" @click=${() => actions.remove( floor )}>${ICONS.remove}</button>
				`}
			</div>
			<textarea
				aria-label="Descripción del piso ${index + 1}"
				placeholder="Qué hay en este piso y qué dice la gente que viene."
				maxlength=${DESCRIPTION_MAX}
				.value=${floor.description}
				@input=${( event ) => actions.edit( floor, 'description', event.target.value )}
				@change=${actions.save}
			></textarea>
			<div class="editor-bottom">
				<label class="switch">
					<input type="checkbox" role="switch" .checked=${floor.closed} @change=${( event ) => actions.setClosed( floor, event.target.checked )}>
					Cerrado
				</label>
				<span>${floor.description.length}/${DESCRIPTION_MAX}</span>
			</div>
		</li>`;
}

function settingsView( state, actions ) {
	const { floors, thresholds } = state.settings;
	const [ entrance, ...upper ] = floors;
	const terrace = upper.pop();
	const threshold = percent( thresholds[ state.current ] ?? 0 );

	return html`
		<section class="column settings" aria-labelledby="settings-title" style="--width: ${state.widths.settings}">
			<header class="column-head">
				<h2 id="settings-title">Ajustes</h2>
			</header>
			<div class="column-body">
				<fieldset class="group">
					<legend>Modelo</legend>
					${Object.keys( MODELS ).map( ( id ) => modelView( id, state, actions ) )}
					<label class="threshold">
						<span>Umbral</span>
						<output>${threshold}%</output>
						<input
							type="range"
							min="0"
							max="100"
							step="5"
							.value=${String( threshold )}
							?disabled=${state.current === null}
							@input=${actions.setThreshold}
							@change=${actions.save}
						>
					</label>
				</fieldset>

				<fieldset class="group">
					<legend>Pisos</legend>
					<p class="presets">
						Llenalo por mí
						${PRESETS.map( ( preset ) => html`<button class="icon tip" type="button" aria-label=${preset.name} @click=${() => actions.fill( preset )}>${PRESET_ICONS[ preset.icon ]}</button>` )}
						<button class="chip" type="button" @click=${actions.clear}>Vaciar</button>
					</p>
					<ol class="editor">
						${editorView( terrace, floors, actions )}
						<li>
							<button class="editor-add" type="button" ?disabled=${floors.length >= MAX_FLOORS} @click=${actions.add}>${ICONS.add} Agregar un piso</button>
						</li>
						${repeat( upper.reverse(), ( floor ) => floor, ( floor ) => editorView( floor, floors, actions ) )}
						${editorView( entrance, floors, actions )}
					</ol>
				</fieldset>
			</div>
			${resizerView( 'settings', 'Ancho de Ajustes', state, actions )}
		</section>`;
}

/** The parts of one line of JSON: its indent, its key, its value and its comma. */
const JSON_LINE = /^(\s*)(?:("(?:[^"\\]|\\.)*"): )?(.*?)(,?)$/;

/**
 * Writes a value as JSON with a color for keys, strings and numbers.
 * A number with decimals always shows four of them. A probability and its percentage then show the same digits.
 * Some values get a gray hint after them, the way a debugger shows a value next to the code.
 * A floor's id gets the name the floor had. A confidence or a probability gets its percentage.
 *
 * @param value - What decide() returned.
 * @param names - The name every floor had when the model answered, by the floor's id.
 */
function codeView( value, names ) {
	// The keys of the objects that the current line is inside of, the outermost first.
	const inside = [];

	return JSON.stringify( value, null, 2 ).split( '\n' ).map( ( line, index ) => {
		const [ , indent, key, rest, comma ] = line.match( JSON_LINE );
		let shown = rest;
		let hint;

		if ( rest === '{' || rest === '[' ) {
			inside.push( key );
		} else if ( rest === '}' || rest === ']' ) {
			inside.pop();
		} else if ( rest.startsWith( '"' ) ) {
			shown = html`<span class="string">${rest}</span>`;
			hint = names.get( JSON.parse( rest ) );
		} else if ( !Number.isNaN( Number( rest ) ) ) {
			const number = Number( rest );

			shown = html`<span class="number">${Number.isInteger( number ) ? rest : number.toFixed( 4 )}</span>`;

			if ( key === '"confidence"' || inside.at( -1 ) === '"probabilities"' ) {
				hint = `${( number * 100 ).toFixed( 2 )}%`;
			}
		}

		return html`${index ? '\n' : nothing}${indent}${key ? html`<span class="key">${key}</span>: ` : nothing}${shown}${comma}${hint ? html`<span class="hint">${hint}</span>` : nothing}`;
	} );
}

/**
 * Turns the tokens Google read into the price of a call in US dollars.
 * A call to Chrome's model has no tokens and costs nothing.
 */
const price = ( tokens = 0 ) => ( tokens === 0 ? 'US$ 0' : `US$ ${( tokens * CLOUD_PRICE / 1e6 ).toFixed( 6 )}` );

/**
 * One decision in the Console, with the phrase, the model, the time it took, its price and what the model answered.
 */
function entryView( entry ) {
	const tokens = entry.answer?.tokens;

	return html`
		<article class="entry" data-model=${entry.model}>
			<p class="entry-phrase">"${entry.phrase}"</p>
			<ul class="entry-meta">
				<li>${MODELS[ entry.model ].name}</li>
				<li>${entry.ms} ms</li>
				${tokens ? html`<li>${tokens} tokens</li>` : nothing}
				${entry.answer ? html`<li>${price( tokens )}</li>` : nothing}
			</ul>
			${entry.error
				? html`<p class="entry-error">${entry.error}</p>`
				: html`<pre class="entry-output">${codeView( entry.answer, entry.names )}</pre>`}
		</article>`;
}

function consoleView( state, actions ) {
	const tokens = state.log.reduce( ( total, entry ) => total + ( entry.answer?.tokens ?? 0 ), 0 );

	return html`
		<section class="column console" aria-labelledby="console-title">
			<header class="column-head">
				<h2 id="console-title">Consola</h2>
				${tokens ? html`<span class="total">Total con Gemini: ${price( tokens )}</span>` : nothing}
				${state.log.length ? html`<button class="chip" type="button" @click=${actions.clearLog}>Limpiar</button>` : nothing}
			</header>
			<div class="column-body" role="log" aria-label="Decisiones">
				${state.log.map( entryView )}
			</div>
		</section>`;
}

/**
 * One floor of the building, with the percentage the model gave it in the last answer.
 * The stylesheet sizes the floor's text by the height of the list item around it.
 */
function floorView( floor, state, threshold ) {
	const probability = state.answer?.probabilities[ floor.id ];
	const winner = state.answer?.label === floor.id;
	// The floor the model picked looks left out under the threshold only when the rules use it.
	const picked = !winner ? nothing : !state.usesThreshold || state.answer.confidence >= threshold ? 'yes' : 'no';

	return html`
		<li>
			<div class="floor" ?data-here=${floor.number - 1 === state.at} ?data-closed=${floor.closed} data-picked=${picked}>
				<span class="floor-plate">${floor.number}</span>
				<div class="floor-text">
					<h3><span class="floor-name">${floor.name}</span>${floor.closed ? html`<span class="tag" data-tone="stop">Cerrado</span>` : nothing}</h3>
					<p>${floor.description}</p>
				</div>
				<div class="match">
					<span class="match-track" style="--p: ${percent( probability ?? 0 )}%; --t: ${percent( threshold )}%">
						<span class="match-fill"></span>
						${state.current === null || !state.usesThreshold ? nothing : html`<span class="match-threshold"></span>`}
					</span>
					<span class="match-value">${probability === undefined ? '' : `${percent( probability )}%`}</span>
				</div>
			</div>
		</li>`;
}

/**
 * The line under the phrase box, with how to talk to the elevator or what the speech recognition is doing.
 */
function talkView( talk ) {
	if ( talk.status === 'listening' ) {
		return html`<span class="live"></span>Escuchando...`;
	}

	if ( talk.status === 'finishing' ) {
		return 'Terminando...';
	}

	if ( talk.status === 'installing' ) {
		return 'Instalando el reconocimiento de voz...';
	}

	if ( talk.note ) {
		return talk.note;
	}

	return talk.status === 'ready' || talk.status === 'downloadable' ? html`Mantené presionada la <kbd>barra espaciadora</kbd> para hablar` : nothing;
}

function buildingView( state, actions ) {
	const floors = numbered( state.settings.floors );
	const threshold = state.settings.thresholds[ state.current ] ?? 0;
	const listening = state.talk.status === 'listening' || state.talk.status === 'finishing';

	return html`
		<section class="column building" aria-label="El edificio" style="--width: ${state.widths.building}">
			${resizerView( 'building', 'Ancho del edificio', state, actions )}
			<div class="scene">
				<div class="tower" style="--at: ${state.at}; --trip: ${state.trip}; --floors: ${floors.length}">
					<ol class="floors">
						${floors.reverse().map( ( floor ) => floorView( floor, state, threshold ) )}
					</ol>
					<div class="shaft" aria-hidden="true">
						<div class="car" ?data-moving=${state.moving}>
							<div class="cabin">
								<span class="car-display">
									<span class="car-number">${state.shown + 1}</span>
									<span class="car-heading" data-way=${state.heading ?? nothing}>${ICONS.heading}</span>
								</span>
								<span class="car-doors"><i></i><i></i></span>
							</div>
						</div>
					</div>
				</div>
			</div>
			<div class="street">
				<div class="lane">
					<form class="say" @submit=${actions.submit}>
						<input
							type="text"
							data-talk
							aria-label="A dónde vas"
							placeholder="¿A dónde vas?"
							autocomplete="off"
							maxlength="300"
							.value=${live( listening ? state.talk.hearing : state.phrase )}
							?readonly=${listening}
							@input=${actions.type}
						>
						<button class="send" aria-label="Enviar" ?disabled=${state.busy || state.current === null}>${ICONS.send}</button>
					</form>
				</div>
				<p class="talk">${talkView( state.talk )}</p>
			</div>
		</section>`;
}

/**
 * The question before a person's floors go away.
 * The browser closes it on either button and on Escape.
 */
function askView( actions ) {
	return html`
		<dialog class="ask" aria-labelledby="ask-title" aria-describedby="ask-text" @close=${actions.answer}>
			<form method="dialog">
				<h2 id="ask-title">¿Seguro?</h2>
				<p id="ask-text">Vas a perder los pisos que tenés entre la entrada y la terraza.</p>
				<div class="ask-buttons">
					<button class="chip">Cancelar</button>
					<button class="chip danger" value="yes">Sí, borrarlos</button>
				</div>
			</form>
		</dialog>`;
}

/**
 * Draws the whole screen.
 *
 * @param state - The page's state, plus `current`, the model that answers the next phrase.
 * @param actions - The handlers of app.js.
 * @returns The three columns and the question.
 */
export function view( state, actions ) {
	return [ settingsView( state, actions ), consoleView( state, actions ), buildingView( state, actions ), askView( actions ) ];
}
