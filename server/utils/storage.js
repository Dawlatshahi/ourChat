import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { fileExtension } from '../middlewares/Upload.js';

// Cloudinary reads CLOUDINARY_URL (cloudinary://key:secret@cloud_name) by itself.
const useCloudinary = Boolean(process.env.CLOUDINARY_URL);
if (useCloudinary) cloudinary.config({ secure: true });

/**
 * Saves an uploaded file and returns what goes in the message:
 * a full https URL on Cloudinary, or a relative uploads/ path locally.
 * folder is 'images' or 'recordings'.
 */
export async function saveUpload(file, folder) {
	if (useCloudinary) {
		const result = await new Promise((resolve, reject) => {
			const stream = cloudinary.uploader.upload_stream(
				{
					folder: `ourchat/${folder}`,
					// Cloudinary files audio under its "video" type.
					resource_type: folder === 'images' ? 'image' : 'video',
				},
				(err, res) => (err ? reject(err) : resolve(res))
			);
			stream.end(file.buffer);
		});
		return result.secure_url;
	}

	// Development: random file name, never the user's original name.
	const dir = path.join('uploads', folder);
	await mkdir(dir, { recursive: true });
	const name = `${randomUUID()}${fileExtension(file)}`;
	await writeFile(path.join(dir, name), file.buffer);
	return `uploads/${folder}/${name}`;
}
