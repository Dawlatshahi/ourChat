import axios from 'axios';
import React, { useEffect, useState } from 'react';
import Avatar from '../components/common/Avatar';
import Input from '../components/common/Input';
import { CHECK_USER_ROUTE, onBoardUserRoute } from '../utils/ApiRoutes';

import Resizer from 'react-image-file-resizer';

import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { toast } from 'react-toastify';
import { useRouter } from 'next/router';
import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth } from '@/utils/FirebaseConfig';

export default function OnBoarding() {
	const router = useRouter();

	const [{ userInfo, newUser }, dispatch] = useStateProvider();

	const [image, setImage] = useState(
		userInfo?.profileImage || '/default_avatar.png'
	);
	const [name, setName] = useState(userInfo?.name || '');
	const [about, setAbout] = useState('');

	// Works after a page reload too: take name and photo from the Google account.
	useEffect(() => {
		if (userInfo?.id && !newUser) {
			router.push('/');
			return;
		}
		const unsubscribe = onAuthStateChanged(firebaseAuth, async (currentUser) => {
			if (!currentUser) {
				router.push('/login');
				return;
			}
			// Already has a profile? Go straight to the chats.
			try {
				const { data } = await axios.post(CHECK_USER_ROUTE);
				if (data.status) {
					dispatch({ type: reducerCases.SET_NEW_USER, newUser: false });
					dispatch({
						type: reducerCases.SET_USER_INFO,
						userInfo: {
							id: data.data.id,
							name: data.data.name,
							email: data.data.email,
							profileImage: data.data.profilePicture,
							status: data.data.about,
						},
					});
					router.replace('/');
					return;
				}
			} catch {
				// Server unreachable: stay here, saving will show the error.
			}
			setName((prev) => prev || currentUser.displayName || '');
			setImage((prev) =>
				prev && prev !== '/default_avatar.png'
					? prev
					: currentUser.photoURL?.replace(/=s\d+-c$/, '=s400-c') ||
						  '/default_avatar.png'
			);
		});
		return unsubscribe;
	}, [userInfo?.id, newUser, router]);

	const resizeFile = (file) =>
		new Promise((resolve) => {
			Resizer.imageFileResizer(
				file,
				300,
				300,
				'PNG',
				80,
				0,
				(uri) => {
					resolve(uri);
				},
				'base64'
			);
		});

	const [saving, setSaving] = useState(false);

	const onBoardUser = async () => {
		if (!validateDetails()) return;
		setSaving(true);
		try {
			// Shrink the picture before sending it (any URL, data URL or local file).
			let resizedImage = image;
			try {
				const blob = await (await fetch(image)).blob();
				resizedImage = await resizeFile(blob);
			} catch {
				// Some image hosts block this; keep the original URL instead.
			}
			// The server takes the email from the login token.
			const { data } = await axios.post(onBoardUserRoute, {
				name: name.trim(),
				about: about.trim() || 'Available',
				image: resizedImage,
			});
			if (data.status) {
				dispatch({ type: reducerCases.SET_NEW_USER, newUser: false });
				dispatch({
					type: reducerCases.SET_USER_INFO,
					userInfo: {
						id: data.data.id,
						name: data.data.name,
						email: data.data.email,
						profileImage: data.data.profilePicture,
						status: data.data.about,
					},
				});
				router.push('/');
			}
		} catch (error) {
			console.error(error);
			toast.error(
				error?.response?.data?.msg || 'Could not create your profile.'
			);
		} finally {
			setSaving(false);
		}
	};

	const validateDetails = () => {
		if (name.trim().length < 3) {
			toast.error('Display name needs at least 3 characters.');
			return false;
		}
		return true;
	};

	return (
		<div className="relative bg-app min-h-screen w-full flex items-center justify-center px-4 py-10 text-primary-strong">
			<div className="w-full max-w-2xl rounded-2xl bg-surface/80 backdrop-blur-xl border border-conversation-border shadow-2xl p-8 sm:p-10">
				<h1 className="text-2xl sm:text-3xl font-semibold text-primary-strong">
					Create your profile
				</h1>
				<p className="mt-1 text-secondary">
					This is how other people will see you on ourChat.
				</p>
				<div className="mt-8 flex flex-col-reverse sm:flex-row items-center gap-10">
					<div className="flex w-full flex-col gap-5">
						<Input name="Display Name" state={name} setState={setName} label />
						<Input name="About" state={about} setState={setAbout} label />
						<button
							className="mt-2 w-full rounded-xl bg-accent px-5 py-3 font-medium text-white shadow hover:bg-accent-strong transition disabled:opacity-60"
							onClick={onBoardUser}
							disabled={saving}
						>
							{saving ? 'Creating profile…' : 'Create profile'}
						</button>
					</div>
					<div className="shrink-0">
						<Avatar type="xl" image={image} setImage={setImage} />
						<p className="mt-2 text-center text-xs text-secondary">
							Click the photo to change it
						</p>
					</div>
				</div>
			</div>
		</div>
	);
}
