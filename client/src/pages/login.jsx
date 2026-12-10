import axios from 'axios';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import React, { useEffect, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { IoLogoWechat } from 'react-icons/io5';
import { toast } from 'react-toastify';
import { firebaseAuth } from '../utils/FirebaseConfig';

import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { CHECK_USER_ROUTE } from '@/utils/ApiRoutes';
import { useRouter } from 'next/router';

export default function Login() {
	const router = useRouter();
	const [{ userInfo, newUser }, dispatch] = useStateProvider();
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (userInfo?.id && !newUser) router.push('/');
	}, [userInfo, newUser, router]);

	const login = async () => {
		setLoading(true);
		try {
			const provider = new GoogleAuthProvider();
			const {
				user: { displayName: name, email, photoURL: profileImage },
			} = await signInWithPopup(firebaseAuth, provider);

			if (!email) return;
			// The server reads the email from the login token.
			const { data } = await axios.post(CHECK_USER_ROUTE);

			if (!data.status) {
				dispatch({ type: reducerCases.SET_NEW_USER, newUser: true });
				dispatch({
					type: reducerCases.SET_USER_INFO,
					userInfo: { name, email, profileImage, status: 'Available' },
				});
				router.push('/onboarding');
			} else {
				dispatch({
					type: reducerCases.SET_USER_INFO,
					userInfo: {
						id: data.data.id,
						email: data.data.email,
						name: data.data.name,
						profileImage: data.data.profilePicture,
						status: data.data.about,
					},
				});
				router.push('/');
			}
		} catch (error) {
			if (error?.code === 'auth/popup-closed-by-user') return;
			console.error(error);
			toast.error(
				error?.response
					? 'The server rejected the login. Check the server logs.'
					: 'Login failed. Is the server running?'
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="relative bg-app min-h-screen w-full flex items-center justify-center px-4">
			<div className="w-full max-w-md rounded-2xl bg-surface/80 backdrop-blur-xl border border-conversation-border shadow-2xl p-8 sm:p-10 text-center">
				<div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-accent/10">
					<IoLogoWechat className="h-12 w-12 text-accent" />
				</div>
				<h1 className="text-3xl sm:text-4xl font-semibold text-primary-strong">
					ourChat
				</h1>
				<p className="mt-2 text-secondary">
					Real-time messaging with voice notes, images and calls.
				</p>

				<ul className="mt-8 space-y-2 text-left text-sm text-panel-header-icon">
					<li>• Instant messages with read receipts</li>
					<li>• Share photos and voice notes</li>
					<li>• Voice and video calls</li>
				</ul>

				<button
					className="mt-10 w-full flex items-center justify-center gap-3 rounded-xl border border-conversation-border bg-white px-5 py-3 font-medium text-slate-800 shadow-sm hover:bg-slate-50 transition disabled:opacity-60"
					onClick={login}
					disabled={loading}
				>
					<FcGoogle className="text-2xl" />
					{loading ? 'Signing in…' : 'Continue with Google'}
				</button>
				<p className="mt-4 text-xs text-secondary">
					We only use your Google name, email and photo for your profile.
				</p>
			</div>
		</div>
	);
}
