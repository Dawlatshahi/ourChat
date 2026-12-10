import axios from 'axios';
import { HOST } from './ApiRoutes';
import { getIdToken } from './authToken';

// Attach the Firebase ID token to every request sent to our own API.
axios.interceptors.request.use(async (config) => {
	if (typeof window !== 'undefined' && config.url?.startsWith(HOST)) {
		const token = await getIdToken();
		if (token) config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});
