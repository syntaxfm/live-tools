import { handleErrorWithSentry, replayIntegration } from '@sentry/sveltekit';
import * as Sentry from '@sentry/sveltekit';
import type { HandleClientError } from '@sveltejs/kit';
import { isStaleBuildChunkError } from '$lib/utils/build-chunks';

const STALE_BUILD_RELOAD_KEY = 'stale-build-reload-at';
const STALE_BUILD_RELOAD_COOLDOWN_MS = 30_000;

Sentry.init({
	dsn: 'https://d5f9d63fc06bdce24d0dfc36f3cc33d2@o4507217476845568.ingest.us.sentry.io/4511338880434176',

	tracesSampleRate: 1.0,

	// Enable logs to be sent to Sentry
	enableLogs: true,

	// This sets the sample rate to be 10%. You may want this to be 100% while
	// in development and sample at a lower rate in production
	replaysSessionSampleRate: 0.1,

	// If the entire session is not sampled, use the below sample rate to sample
	// sessions when an error occurs.
	replaysOnErrorSampleRate: 1.0,

	// If you don't want to use Session Replay, just remove the line below:
	integrations: [replayIntegration()],

	// Enable sending user PII (Personally Identifiable Information)
	// https://docs.sentry.io/platforms/javascript/guides/sveltekit/configuration/options/#sendDefaultPii
	sendDefaultPii: true
});

const reportErrorToSentry = handleErrorWithSentry<HandleClientError>();

// A long-lived tab (an OBS overlay especially) can outlive a rebuild/deploy and then ask for
// a hashed route chunk that no longer exists. SvelteKit only self-reloads when
// `_app/version.json` already reports the new version; if it doesn't (e.g. mid-rebuild),
// the tab is left on the error page for good. Reload once to pick up the current build,
// with a cooldown so a chunk that is genuinely missing can't cause a reload loop.
function reloadForNewBuild(): boolean {
	try {
		const lastReloadAt = Number(sessionStorage.getItem(STALE_BUILD_RELOAD_KEY) ?? 0);
		if (Date.now() - lastReloadAt < STALE_BUILD_RELOAD_COOLDOWN_MS) return false;
		sessionStorage.setItem(STALE_BUILD_RELOAD_KEY, String(Date.now()));
	} catch (error) {
		console.error('Unable to track stale-build reload; not reloading', error);
		return false;
	}
	location.reload();
	return true;
}

export const handleError: HandleClientError = (input) => {
	if (isStaleBuildChunkError(input.error) && reloadForNewBuild()) return;
	return reportErrorToSentry(input);
};
