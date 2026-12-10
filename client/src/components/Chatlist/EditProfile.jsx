import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { UPDATE_PROFILE_ROUTE } from '@/utils/ApiRoutes';
import axios from 'axios';
import { useRouter } from 'next/router';
import React, { useState } from 'react';
import { BiArrowBack, BiLogOut } from 'react-icons/bi';
import { toast } from 'react-toastify';
import Avatar from '../common/Avatar';

// Profile panel: change photo, name and about, or log out.
export default function EditProfile({ userInfo, onClose }) {
	const router = useRouter();
	const [, dispatch] = useStateProvider();
	const [name, setName] = useState(userInfo?.name ?? '');
	const [bio, setBio] = useState(userInfo?.status ?? '');
	const [image, setImage] = useState(userInfo?.profileImage ?? '');
	const [saving, setSaving] = useState(false);

	const changed =
		name !== (userInfo?.name ?? '') ||
		bio !== (userInfo?.status ?? '') ||
		image !== (userInfo?.profileImage ?? '');

	const save = async () => {
		if (name.trim().length < 3) {
			toast.error('Name needs at least 3 characters.');
			return;
		}
		setSaving(true);
		try {
			// The server updates the logged-in user's own profile.
			const { data } = await axios.post(UPDATE_PROFILE_ROUTE, {
				name: name.trim(),
				bio: bio.trim(),
				profilePicture: image,
			});
			dispatch({
				type: reducerCases.SET_USER_INFO,
				userInfo: {
					...userInfo,
					name: data.user.name,
					status: data.user.about,
					profileImage: data.user.profilePicture,
				},
			});
			toast.success('Profile saved');
		} catch (error) {
			const reason = error.response?.data?.error || error.message;
			toast.error(`Could not save profile: ${reason}`);
		} finally {
			setSaving(false);
		}
	};

	if (!userInfo) return null;

	return (
		<div className="flex h-full flex-col">
			<div className="flex h-16 shrink-0 items-center gap-4 border-b border-conversation-border bg-panel-header-background px-4 text-primary-strong">
				<button
					onClick={onClose}
					aria-label="Back"
					className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-background-default-hover"
				>
					<BiArrowBack className="text-xl" />
				</button>
				<span className="text-lg font-medium">Profile</span>
			</div>

			<div className="min-h-0 flex-auto overflow-auto custom-scrollbar px-6 py-8">
				<div className="flex flex-col items-center">
					<Avatar type="xl" image={image} setImage={setImage} />
					<p className="mt-2 text-xs text-secondary">Hover the photo to change it</p>
				</div>

				<div className="mt-8 flex flex-col gap-5">
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-medium text-accent">Name</span>
						<input
							type="text"
							value={name}
							maxLength={50}
							onChange={(e) => setName(e.target.value)}
							className="rounded-xl border border-conversation-border bg-input-background px-4 py-2.5 text-primary-strong focus:outline-none focus:ring-2 focus:ring-accent/40"
						/>
					</label>
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-medium text-accent">About</span>
						<textarea
							value={bio}
							maxLength={140}
							rows={3}
							onChange={(e) => setBio(e.target.value)}
							className="resize-none rounded-xl border border-conversation-border bg-input-background px-4 py-2.5 text-primary-strong focus:outline-none focus:ring-2 focus:ring-accent/40"
						/>
					</label>
					<div className="flex flex-col gap-1.5">
						<span className="text-sm font-medium text-accent">Email</span>
						<p className="px-1 text-sm text-secondary">{userInfo.email}</p>
					</div>

					<button
						onClick={save}
						disabled={!changed || saving}
						className="rounded-xl bg-accent px-5 py-2.5 font-medium text-white shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{saving ? 'Saving…' : 'Save changes'}
					</button>
				</div>
			</div>

			<div className="shrink-0 border-t border-conversation-border p-4">
				<button
					onClick={() => router.push('/logout')}
					className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-red-500 transition hover:bg-red-500/10"
				>
					<BiLogOut />
					Log out
				</button>
			</div>
		</div>
	);
}
