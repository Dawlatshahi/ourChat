import { Router } from 'express';
import {
	addAudioMessage,
	addImageMessage,
	addMessage,
	deleteMessage,
	editMessage,
	getInitialContactsWithMessages,
	getMessages,
	reactToMessage,
} from '../controllers/MessageController.js';
import { requireUser } from '../middlewares/AuthMiddleware.js';
import { uploadAudio, uploadImage } from '../middlewares/Upload.js';

const router = Router();

// Every message route acts as the logged-in user (req.userId).
router.use(requireUser);

router.post('/add-message', addMessage);
router.get('/get-messages/:to', getMessages);
router.get('/get-initial-contacts', getInitialContactsWithMessages);

router.post('/add-audio-message', uploadAudio.single('audio'), addAudioMessage);
router.post('/add-image-message', uploadImage.single('image'), addImageMessage);

router.delete('/delete-message/:id', deleteMessage);
router.patch('/edit-message/:id', editMessage);
router.post('/react/:id', reactToMessage);

export default router;
