import { Router } from 'express';
import {
	checkUser,
	generateToken,
	getAllUsers,
	onBoardUser,
	updateProfile,
} from '../controllers/AuthController.js';
import {
	requireFirebaseAuth,
	requireUser,
} from '../middlewares/AuthMiddleware.js';

const router = Router();

// Only need a Firebase login (the user may not be onboarded yet).
router.post('/check-user', requireFirebaseAuth, checkUser);
router.post('/onBoardUser', requireFirebaseAuth, onBoardUser);

// Need an onboarded user.
router.get('/get-contacts', requireUser, getAllUsers);
router.get('/generate-token', requireUser, generateToken);
router.post('/update-profile', requireUser, updateProfile);

export default router;
