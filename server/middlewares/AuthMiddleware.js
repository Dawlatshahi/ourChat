import { adminAuth } from '../utils/firebaseAdmin.js';
import getPrismaInstance from '../utils/PrismaClient.js';

// Verifies a Firebase ID token and returns its decoded payload.
export async function verifyIdToken(token) {
	const decoded = await adminAuth.verifyIdToken(token);
	if (!decoded.email) throw new Error('Token has no email');
	return decoded;
}

// Looks up the app user that belongs to a verified email.
export async function findUserIdByEmail(email) {
	const user = await getPrismaInstance().user.findUnique({
		where: { email },
		select: { id: true },
	});
	return user?.id ?? null;
}

function getBearerToken(req) {
	const header = req.headers.authorization || '';
	return header.startsWith('Bearer ') ? header.slice(7) : null;
}

// Requires a valid Firebase login. Sets req.authEmail.
export const requireFirebaseAuth = async (req, res, next) => {
	const token = getBearerToken(req);
	if (!token) {
		return res.status(401).json({ msg: 'Not authenticated', status: false });
	}
	try {
		const { email } = await verifyIdToken(token);
		req.authEmail = email;
		next();
	} catch (err) {
		console.warn('Token check failed:', err.code || err.message);
		return res
			.status(401)
			.json({ msg: 'Invalid or expired token', status: false });
	}
};

// Requires a valid Firebase login AND a finished onboarding. Sets req.userId.
export const requireUser = [
	requireFirebaseAuth,
	async (req, res, next) => {
		try {
			const userId = await findUserIdByEmail(req.authEmail);
			if (!userId) {
				return res
					.status(403)
					.json({ msg: 'Please finish onboarding first', status: false });
			}
			req.userId = userId;
			next();
		} catch (err) {
			next(err);
		}
	},
];
