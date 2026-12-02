// Whether the code you write in the workshop folder is there yet. The page and the server both use it.

/**
 * Says whether a function has code in its body, other than comments.
 * Each decide() in the workshop folder starts with a comment alone. The page then shows that the model still needs its code.
 * It only finds out whether there is code, not whether that code works. The Console shows an error when it doesn't.
 *
 * @param fn - The function.
 * @returns True when the body has code.
 */
export function hasCode( fn ) {
	const source = String( fn );
	const body = source.slice( source.indexOf( '{' ) + 1, source.lastIndexOf( '}' ) );

	return body.replace( /\/\*[\s\S]*?\*\//g, '' ).replace( /\/\/.*$/gm, '' ).trim() !== '';
}
