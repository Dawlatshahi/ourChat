import multer from 'multer';

const IMAGE_TYPES = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/gif': '.gif',
	'image/webp': '.webp',
};

// Browsers often send recordings with an empty or generic type.
const AUDIO_TYPES = {
	'audio/mpeg': '.mp3',
	'audio/mp3': '.mp3',
	'audio/ogg': '.ogg',
	'audio/webm': '.webm',
	'audio/wav': '.wav',
	'audio/x-wav': '.wav',
	'application/octet-stream': '.mp3',
	'': '.mp3',
};

export const baseType = (file) => (file.mimetype || '').split(';')[0].trim();

// Files are kept in memory; utils/storage.js then sends them to Cloudinary
// (production) or writes them to the local uploads/ folder (development).
function createUpload({ types, maxSizeMb }) {
	return multer({
		storage: multer.memoryStorage(),
		limits: { fileSize: maxSizeMb * 1024 * 1024, files: 1 },
		fileFilter: (req, file, cb) => {
			if (baseType(file) in types) return cb(null, true);
			const err = new Error('File type not allowed');
			err.status = 400;
			cb(err);
		},
	});
}

export const fileExtension = (file) =>
	IMAGE_TYPES[baseType(file)] || AUDIO_TYPES[baseType(file)] || '';

export const uploadImage = createUpload({
	types: IMAGE_TYPES,
	maxSizeMb: 5,
});

export const uploadAudio = createUpload({
	types: AUDIO_TYPES,
	maxSizeMb: 10,
});
