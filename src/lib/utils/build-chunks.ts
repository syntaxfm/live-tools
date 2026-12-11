// Messages browsers use when a hashed `_app/immutable/*` chunk can no longer be fetched,
// which happens when a tab still runs an older build than the one the server now serves.
// Chromium (incl. OBS browser sources), Firefox, Safari.
const STALE_CHUNK_ERROR_MESSAGES = [
	'Failed to fetch dynamically imported module',
	'error loading dynamically imported module',
	'Importing a module script failed'
];

export function isStaleBuildChunkError(error: unknown): boolean {
	if (!(error instanceof Error)) return false;
	return STALE_CHUNK_ERROR_MESSAGES.some((message) => error.message.includes(message));
}
