import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Verifying Firebase ID tokens only needs the project ID (no service account).
if (!getApps().length) {
	initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
}

export const adminAuth = getAuth();
