import React, { useEffect } from 'react';
import { IoClose, IoDownloadOutline } from 'react-icons/io5';

// Full-screen image viewer. Closes on Esc, the X button or a click outside the image.
export default function ImageLightbox({ src, onClose }) {
	useEffect(() => {
		// Capture phase + stopPropagation: Esc closes only the viewer, not the chat behind it.
		const onKey = (e) => {
			if (e.key !== 'Escape') return;
			e.stopPropagation();
			onClose();
		};
		window.addEventListener('keydown', onKey, true);
		return () => window.removeEventListener('keydown', onKey, true);
	}, [onClose]);

	return (
		<div
			className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
			onClick={onClose}
			role="dialog"
			aria-modal="true"
		>
			<div className="absolute right-4 top-4 flex gap-2">
				<a
					href={src}
					download
					target="_blank"
					rel="noreferrer"
					onClick={(e) => e.stopPropagation()}
					className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
					aria-label="Download"
				>
					<IoDownloadOutline size={20} />
				</a>
				<button
					onClick={onClose}
					className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
					aria-label="Close"
				>
					<IoClose size={22} />
				</button>
			</div>
			<img
				src={src}
				alt="Full size"
				className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
				onClick={(e) => e.stopPropagation()}
			/>
		</div>
	);
}
