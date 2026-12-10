import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { setSetting } from '@/utils/settings';
import React, { useEffect, useState } from 'react';
import { BsMoonStars, BsSun } from 'react-icons/bs';
import { IoLogoWechat, IoPersonCircleOutline, IoSettingsOutline } from 'react-icons/io5';
import { RiChatNewLine } from 'react-icons/ri';

function QuickAction({ icon: Icon, label, onClick }) {
	return (
		<button onClick={onClick} className="group flex w-24 flex-col items-center gap-2">
			<span className="flex h-14 w-14 items-center justify-center rounded-full border border-conversation-border bg-surface text-xl text-panel-header-icon shadow-sm transition group-hover:border-accent/50 group-hover:text-accent">
				<Icon />
			</span>
			<span className="text-xs text-secondary group-hover:text-primary-strong">{label}</span>
		</button>
	);
}

// Shown on the right when no chat is open.
export default function Empty() {
	const [{ userInfo }, dispatch] = useStateProvider();
	const [dark, setDark] = useState(false);
	const [mod, setMod] = useState('Ctrl');

	useEffect(() => {
		setDark(document.documentElement.classList.contains('dark'));
		if (/Mac|iPhone|iPad/.test(navigator.platform)) setMod('⌘');
	}, []);

	const toggleTheme = () => {
		setSetting('theme', dark ? 'light' : 'dark');
		setDark(!dark);
	};

	const firstName = userInfo?.name?.split(' ')[0];

	return (
		<div className="relative flex h-full w-full flex-col items-center justify-center gap-8 bg-app px-6 text-center">
			<div className="w-full max-w-md rounded-3xl border border-conversation-border bg-surface p-8 shadow-sm">
				<div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-accent/10">
					<IoLogoWechat className="h-12 w-12 text-accent" />
				</div>
				<h2 className="mt-5 text-2xl font-semibold text-primary-strong">
					{firstName ? `Welcome, ${firstName}` : 'Welcome to ourChat'}
				</h2>
				<p className="mt-2 text-secondary">
					Pick a conversation on the left, or start a new one.
				</p>
				<button
					onClick={() => dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE })}
					className="mt-6 rounded-full bg-accent-strong px-6 py-2.5 font-medium text-white shadow transition hover:brightness-110"
				>
					Start a new chat
				</button>
			</div>

			<div className="flex flex-wrap justify-center gap-2">
				<QuickAction
					icon={RiChatNewLine}
					label="New chat"
					onClick={() => dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE })}
				/>
				<QuickAction
					icon={IoPersonCircleOutline}
					label="Edit profile"
					onClick={() => dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE })}
				/>
				<QuickAction
					icon={IoSettingsOutline}
					label="Settings"
					onClick={() => dispatch({ type: reducerCases.SET_SETTINGS_PAGE, page: 'main' })}
				/>
				<QuickAction
					icon={dark ? BsSun : BsMoonStars}
					label={dark ? 'Light mode' : 'Dark mode'}
					onClick={toggleTheme}
				/>
			</div>

			<p className="hidden text-xs text-secondary md:block">
				Tip: press{' '}
				<kbd className="rounded border border-conversation-border bg-surface px-1.5 py-0.5">
					{mod} K
				</kbd>{' '}
				to search your chats
			</p>
		</div>
	);
}
