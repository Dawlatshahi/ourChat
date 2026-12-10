import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth } from './FirebaseConfig';

let authReady;

// Resolves once Firebase has restored the login state after a page load.
function waitForAuth() {
	if (!authReady) {
		authReady = new Promise((resolve) => {
			const unsubscribe = onAuthStateChanged(firebaseAuth, () => {
				unsubscribe();
				resolve();
			});
		});
	}
	return authReady;
}

// Returns a fresh Firebase ID token for the logged-in user, or null.
export async function getIdToken() {
	await waitForAuth();
	const user = firebaseAuth.currentUser;
	return user ? user.getIdToken() : null;
}
