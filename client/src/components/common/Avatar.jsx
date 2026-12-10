import React, { useEffect, useState } from 'react';

import { FaCamera } from 'react-icons/fa';
import CapturePhoto from './CapturePhoto';
import ContextMenu from './ContextMenu';
import PhotoLibrary from './PhotoLibrary';
import PhotoPicker from './PhotoPicker';

// Show the default picture if an image URL fails to load.
const fallback = (e) => {
	if (!e.currentTarget.src.endsWith('/default_avatar.png')) {
		e.currentTarget.src = '/default_avatar.png';
	}
};

export default function Avatar({ type, image, setImage }) {
	const [hover, setHover] = useState(false);
	const [showPhotoLibrary, setShowPhotoLibrary] = useState(false);
	const [grabImage, setGrabImage] = useState(false);
	const [isContextMenuVisible, setIsContextMenuVisible] = useState(false);
	const [isFirstRun, setIsFirstRun] = useState(true);
	const [showCapturePhoto, setShowCapturePhoto] = useState(false);
	const [contextMenuCoordinates, setContextMenuCoordinates] = useState({
		x: 0,
		y: 0,
	});

	const contextMenuOptions = [
		{
			name: 'Take Photo',
			callBack: () => {
				setIsContextMenuVisible(false);
				setShowCapturePhoto(true);
			},
		},
		{
			name: 'Choose from Library',
			callBack: () => {
				setIsContextMenuVisible(false);
				setShowPhotoLibrary(true);
			},
		},
		{
			name: 'Upload Photo',
			callBack: () => {
				setIsContextMenuVisible(false);
				setGrabImage(true);
			},
		},
		{
			name: 'Remove Photo',
			callBack: () => {
				setIsContextMenuVisible(false);
				setImage('/default_avatar.png');
			},
		},
	];

	useEffect(() => {
		if (grabImage) {
			const data = document.getElementById('photo-picker');
			data.click();
			document.body.onfocus = (e) => {
				setGrabImage(false);
			};
		}
	}, [grabImage]);

	useEffect(() => {
		const handleClick = () => {
			if (!isFirstRun) {
				setIsContextMenuVisible(false);
				setIsFirstRun(true);
			} else setIsFirstRun(false);
		};
		if (isContextMenuVisible) {
			window.addEventListener('click', handleClick);
		}
		return () => window.removeEventListener('click', handleClick);
	}, [isContextMenuVisible, isFirstRun]);

	const showContextMenu = (e) => {
		e.preventDefault();
		setContextMenuCoordinates({ x: e.pageX, y: e.pageY });
		setIsContextMenuVisible(true);
	};

	const photoPickerOnChange = async (e) => {
		const file = e.target.files[0];
		const reader = new FileReader();
		const data = document.createElement('img');
		reader.onload = function (event) {
			data.src = event.target.result;
			data.setAttribute('data-src', event.target.result);
		};
		reader.readAsDataURL(file);
		setTimeout(() => {
			setImage(data.src);
		}, 100);
	};

	return (
		<>
			<div className="flex items-center justify-center">
				{type === 'sm' && (
					<img
						src={image || '/default_avatar.png'}
						alt="avatar"
						className="h-10 w-10 rounded-full object-cover bg-background-default-hover"
						onError={fallback}
					/>
				)}
				{type === 'lg' && (
					<img
						src={image || '/default_avatar.png'}
						alt="avatar"
						className="h-12 w-12 rounded-full object-cover bg-background-default-hover"
						onError={fallback}
					/>
				)}
				{type === 'xl' && (
					<div
						className="relative cursor-pointer z-0"
						onMouseEnter={() => setHover(true)}
						onMouseLeave={() => setHover(false)}
					>
						<div
							className={`bg-photopicker-overlay-background text-white h-60 w-60 absolute top-0 left-0 rounded-full flex items-center justify-center flex-col text-center gap-2 ${
								hover ? 'visible' : 'hidden'
							}`}
							id="context-opener"
							onClick={(e) => showContextMenu(e)}
						>
							<FaCamera
								className="text-2xl"
								id="context-opener"
								onClick={(e) => showContextMenu(e)}
							/>
							<span
								className=""
								id="context-opener"
								onClick={(e) => showContextMenu(e)}
							>
								Change <br></br> Profile <br></br> Photo
							</span>
						</div>
						<div className="flex items-center justify-center">
							<img
								src={image || '/default_avatar.png'}
								alt="avatar"
								className={`h-60 w-60 rounded-full object-cover `}
							/>
						</div>
					</div>
				)}
			</div>
			{isContextMenuVisible && (
				<ContextMenu
					options={contextMenuOptions}
					coordinates={contextMenuCoordinates}
					contextMenu={isContextMenuVisible}
					setContextMenu={setIsContextMenuVisible}
				/>
			)}
			{grabImage && <PhotoPicker onChange={photoPickerOnChange} />}
			{showPhotoLibrary && (
				<PhotoLibrary
					setImage={setImage}
					hidePhotoLibrary={setShowPhotoLibrary}
				/>
			)}
			{showCapturePhoto && (
				<CapturePhoto setImage={setImage} hide={setShowCapturePhoto} />
			)}
		</>
	);
}
