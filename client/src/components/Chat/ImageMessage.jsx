import { HOST } from '@/utils/ApiRoutes';
import React, { useState } from 'react';
import ImageLightbox from '../common/ImageLightbox';

// Photo inside a message bubble. Click to open it full screen.
function ImageMessage({ message }) {
	const [open, setOpen] = useState(false);
	const src = message.message.startsWith('http')
		? message.message
		: `${HOST}/${message.message}`;

	return (
		<>
			<button
				onClick={() => setOpen(true)}
				className="block overflow-hidden rounded-xl"
				aria-label="Open photo"
			>
				<img
					src={src}
					alt="Shared photo"
					loading="lazy"
					className="max-h-80 w-64 object-cover transition hover:opacity-90 sm:w-72"
				/>
			</button>
			{open && <ImageLightbox src={src} onClose={() => setOpen(false)} />}
		</>
	);
}

export default ImageMessage;
