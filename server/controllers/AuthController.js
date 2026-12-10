import getPrismaInstance from '../utils/PrismaClient.js';
import { generateToken04 } from '../utils/TokenGenerator.js';

// The email always comes from the verified Firebase token (req.authEmail),
// never from the request body.
export const checkUser = async (request, response, next) => {
	try {
		const email = request.authEmail;
		const prisma = getPrismaInstance();
		const user = await prisma.user.findUnique({ where: { email } });

		if (!user) {
			return response.json({ msg: 'User not found', status: false });
		}
		return response.json({ msg: 'User Found', status: true, data: user });
	} catch (error) {
		next(error);
	}
};

export const onBoardUser = async (request, response, next) => {
	try {
		const email = request.authEmail;
		const { name, about = 'Available', image: profilePicture } = request.body;
		if (!name || !profilePicture) {
			return response
				.status(400)
				.json({ msg: 'Name and Image are required', status: false });
		}
		const prisma = getPrismaInstance();
		const existing = await prisma.user.findUnique({ where: { email } });
		if (existing) {
			return response
				.status(409)
				.json({ msg: 'User already exists', status: false });
		}
		const user = await prisma.user.create({
			data: { email, name, about, profilePicture },
		});
		return response.json({ msg: 'Success', status: true, data: user });
	} catch (error) {
		next(error);
	}
};

// Users can only update their own profile (req.userId).
export const updateProfile = async (req, res, next) => {
	try {
		const { name, bio, profilePicture } = req.body;

		if (!name) {
			return res.status(400).json({ error: 'Name is required' });
		}
		const prisma = getPrismaInstance();
		const updatedUser = await prisma.user.update({
			where: { id: req.userId },
			data: {
				name,
				about: bio,
				...(profilePicture ? { profilePicture } : {}),
			},
		});
		return res.status(200).json({
			message: 'Profile updated successfully',
			user: updatedUser,
		});
	} catch (error) {
		next(error);
	}
};

export const getAllUsers = async (req, res, next) => {
	try {
		const prisma = getPrismaInstance();
		const users = await prisma.user.findMany({
			orderBy: { name: 'asc' },
			select: {
				id: true,
				email: true,
				name: true,
				profilePicture: true,
				about: true,
				lastSeen: true,
			},
		});
		const usersGroupedByInitialLetter = {};
		users.forEach((user) => {
			const initialLetter = user.name.charAt(0).toUpperCase();
			if (!usersGroupedByInitialLetter[initialLetter]) {
				usersGroupedByInitialLetter[initialLetter] = [];
			}
			usersGroupedByInitialLetter[initialLetter].push(user);
		});

		return res.status(200).send({ users: usersGroupedByInitialLetter });
	} catch (error) {
		next(error);
	}
};

// Issues a ZegoCloud call token for the logged-in user only.
export const generateToken = (req, res, next) => {
	try {
		const appID = parseInt(process.env.ZEGO_APP_ID);
		const serverSecret = process.env.ZEGO_APP_SECRET;
		const userId = String(req.userId);
		const effectiveTimeInSeconds = 3600;
		const payload = '';
		if (!appID || !serverSecret) {
			return res.status(500).send('Calls are not configured on the server');
		}
		const token = generateToken04(
			appID,
			userId,
			serverSecret,
			effectiveTimeInSeconds,
			payload
		);
		return res.status(200).json({ token });
	} catch (err) {
		next(err);
	}
};
