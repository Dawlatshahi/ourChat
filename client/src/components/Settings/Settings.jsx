import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { playPing } from '@/utils/notify';
import { setSetting, useSettings } from '@/utils/settings';
import { useRouter } from 'next/router';
import React, { useEffect, useState } from 'react';
import { BiArrowBack, BiChevronRight, BiLogOut } from 'react-icons/bi';
import {
	IoChatbubbleEllipsesOutline,
	IoHelpCircleOutline,
	IoKeypadOutline,
	IoNotificationsOutline,
	IoPersonCircleOutline,
} from 'react-icons/io5';
import Avatar from '../common/Avatar';

const REPO_URL = 'https://github.com/Dawlatshahi/ourChat';

const isMac = () =>
	typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

// ---------- small building blocks ----------

function PanelHeader({ title, onBack }) {
	return (
		<div className="flex h-16 shrink-0 items-center gap-4 border-b border-conversation-border bg-panel-header-background px-4 text-primary-strong">
			{onBack && (
				<button
					onClick={onBack}
					aria-label="Back"
					className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-background-default-hover"
				>
					<BiArrowBack className="text-xl" />
				</button>
			)}
			<span className="text-lg font-semibold">{title}</span>
		</div>
	);
}

function MenuItem({ icon: Icon, title, subtitle, onClick, danger }) {
	return (
		<button
			onClick={onClick}
			className={`flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-background-default-hover ${
				danger ? 'text-red-500' : 'text-primary-strong'
			}`}
		>
			<Icon className={`shrink-0 text-2xl ${danger ? '' : 'text-panel-header-icon'}`} />
			<span className="min-w-0 flex-1">
				<span className="block">{title}</span>
				{subtitle && <span className="block truncate text-sm text-secondary">{subtitle}</span>}
			</span>
			{!danger && <BiChevronRight className="shrink-0 text-xl text-secondary" />}
		</button>
	);
}

function Toggle({ label, description, checked, onChange }) {
	return (
		<label className="flex cursor-pointer items-center gap-4 px-5 py-3.5 hover:bg-background-default-hover">
			<span className="min-w-0 flex-1">
				<span className="block text-primary-strong">{label}</span>
				{description && <span className="block text-sm text-secondary">{description}</span>}
			</span>
			<input
				type="checkbox"
				role="switch"
				className="peer sr-only"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
			/>
			<span
				aria-hidden
				className="relative h-6 w-11 shrink-0 rounded-full bg-secondary/30 transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
			/>
		</label>
	);
}

function SectionTitle({ children }) {
	return (
		<h3 className="px-5 pb-1 pt-5 text-sm font-medium text-accent">{children}</h3>
	);
}

// ---------- screens ----------

function ChatsSettings() {
	const settings = useSettings();
	const themes = [
		['system', 'System default'],
		['light', 'Light'],
		['dark', 'Dark'],
	];
	return (
		<>
			<SectionTitle>Theme</SectionTitle>
			<div className="flex gap-2 px-5 py-2">
				{themes.map(([value, label]) => (
					<button
						key={value}
						onClick={() => setSetting('theme', value)}
						className={`flex-1 rounded-xl border px-3 py-2 text-sm transition ${
							settings.theme === value
								? 'border-accent bg-accent/10 font-medium text-accent'
								: 'border-conversation-border text-primary-strong hover:bg-background-default-hover'
						}`}
					>
						{label}
					</button>
				))}
			</div>
			<SectionTitle>Chat</SectionTitle>
			<Toggle
				label="Chat wallpaper"
				description="Show the doodle pattern behind messages"
				checked={settings.wallpaper}
				onChange={(v) => setSetting('wallpaper', v)}
			/>
			<Toggle
				label="Enter is send"
				description={
					settings.enterToSend
						? 'Enter sends, Shift + Enter adds a new line'
						: `Enter adds a new line, ${isMac() ? '⌘' : 'Ctrl'} + Enter sends`
				}
				checked={settings.enterToSend}
				onChange={(v) => setSetting('enterToSend', v)}
			/>
		</>
	);
}

function NotificationSettings() {
	const settings = useSettings();
	const [permission, setPermission] = useState('default');

	useEffect(() => {
		setPermission(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
	}, []);

	const enableDesktop = async (value) => {
		setSetting('desktopNotifications', value);
		if (value && typeof Notification !== 'undefined' && Notification.permission === 'default') {
			setPermission(await Notification.requestPermission());
		}
	};

	return (
		<>
			<SectionTitle>Messages</SectionTitle>
			<Toggle
				label="Desktop notifications"
				description="Show a pop-up for new messages while ourChat is in the background"
				checked={settings.desktopNotifications}
				onChange={enableDesktop}
			/>
			{settings.desktopNotifications && permission === 'denied' && (
				<p className="mx-5 mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">
					Your browser is blocking notifications for this site. Allow them in the
					browser&apos;s site settings.
				</p>
			)}
			<Toggle
				label="Sounds"
				description="Play a sound for new messages"
				checked={settings.sounds}
				onChange={(v) => setSetting('sounds', v)}
			/>
			<div className="px-5 py-3">
				<button
					onClick={playPing}
					className="rounded-xl border border-conversation-border px-4 py-2 text-sm text-primary-strong transition hover:bg-background-default-hover"
				>
					Play test sound
				</button>
			</div>
		</>
	);
}

export const SHORTCUTS = [
	[['Alt', 'N'], 'New chat'],
	[['Alt', 'S'], 'Settings'],
	[['Alt', 'P'], 'Profile'],
	[['Mod', 'K'], 'Search chats'],
	[['Esc'], 'Close the open chat or panel'],
	[['Enter'], 'Send message'],
	[['Shift', 'Enter'], 'New line in a message'],
];

function ShortcutSettings() {
	const mod = isMac() ? '⌘' : 'Ctrl';
	const alt = isMac() ? '⌥' : 'Alt';
	return (
		<ul className="divide-y divide-conversation-border px-5 py-2">
			{SHORTCUTS.map(([keys, label]) => (
				<li key={label} className="flex items-center justify-between py-3">
					<span className="text-primary-strong">{label}</span>
					<span className="flex gap-1">
						{keys.map((k) => (
							<kbd
								key={k}
								className="min-w-[28px] rounded-md border border-conversation-border bg-input-background px-2 py-0.5 text-center text-xs font-medium text-primary-strong shadow-sm"
							>
								{k === 'Mod' ? mod : k === 'Alt' ? alt : k}
							</kbd>
						))}
					</span>
				</li>
			))}
		</ul>
	);
}

function HelpSettings() {
	return (
		<div className="space-y-4 px-5 py-5 text-sm text-primary-strong">
			<div>
				<h3 className="font-semibold">About ourChat</h3>
				<p className="mt-1 text-secondary">
					A real-time chat app with text, photos, voice notes, replies, reactions,
					and voice and video calls. Built as a bachelor capstone project.
				</p>
			</div>
			<div>
				<h3 className="font-semibold">Built with</h3>
				<p className="mt-1 text-secondary">
					Next.js, React, Tailwind CSS, Socket.IO, Express, Prisma, PostgreSQL,
					Firebase Authentication and ZegoCloud.
				</p>
			</div>
			<div className="flex flex-col gap-2">
				<a
					href={REPO_URL}
					target="_blank"
					rel="noreferrer"
					className="rounded-xl border border-conversation-border px-4 py-2.5 transition hover:bg-background-default-hover"
				>
					Source code on GitHub
				</a>
				<a
					href={`${REPO_URL}/issues/new`}
					target="_blank"
					rel="noreferrer"
					className="rounded-xl border border-conversation-border px-4 py-2.5 transition hover:bg-background-default-hover"
				>
					Report a problem
				</a>
			</div>
		</div>
	);
}

const TITLES = {
	chats: 'Chats',
	notifications: 'Notifications',
	shortcuts: 'Keyboard shortcuts',
	help: 'Help',
};

// Settings panel, opened from the gear icon or the menu.
export default function Settings() {
	const [{ userInfo, settingsPage }, dispatch] = useStateProvider();
	const router = useRouter();
	const open = (page) => dispatch({ type: reducerCases.SET_SETTINGS_PAGE, page });

	if (settingsPage && settingsPage !== 'main') {
		const Screen = {
			chats: ChatsSettings,
			notifications: NotificationSettings,
			shortcuts: ShortcutSettings,
			help: HelpSettings,
		}[settingsPage];
		return (
			<div className="flex h-full flex-col">
				<PanelHeader title={TITLES[settingsPage]} onBack={() => open('main')} />
				<div className="min-h-0 flex-auto overflow-auto custom-scrollbar">
					{Screen && <Screen />}
				</div>
			</div>
		);
	}

	return (
		<div className="flex h-full flex-col">
			<PanelHeader
				title="Settings"
				onBack={() => dispatch({ type: reducerCases.SET_DEFAULT_PAGE })}
			/>
			<div className="min-h-0 flex-auto overflow-auto custom-scrollbar">
				<button
					onClick={() => dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE })}
					className="flex w-full items-center gap-4 border-b border-conversation-border px-5 py-5 text-left transition hover:bg-background-default-hover"
				>
					<Avatar type="lg" image={userInfo?.profileImage} />
					<span className="min-w-0 flex-1">
						<span className="block truncate text-lg font-medium text-primary-strong">
							{userInfo?.name}
						</span>
						<span className="block truncate text-sm text-secondary">
							{userInfo?.status || 'Available'}
						</span>
					</span>
				</button>

				<MenuItem
					icon={IoPersonCircleOutline}
					title="Profile"
					subtitle="Name, profile photo, about"
					onClick={() => dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE })}
				/>
				<MenuItem
					icon={IoChatbubbleEllipsesOutline}
					title="Chats"
					subtitle="Theme, wallpaper, Enter to send"
					onClick={() => open('chats')}
				/>
				<MenuItem
					icon={IoNotificationsOutline}
					title="Notifications"
					subtitle="Message pop-ups and sounds"
					onClick={() => open('notifications')}
				/>
				<MenuItem
					icon={IoKeypadOutline}
					title="Keyboard shortcuts"
					subtitle="Work faster with your keyboard"
					onClick={() => open('shortcuts')}
				/>
				<MenuItem
					icon={IoHelpCircleOutline}
					title="Help"
					subtitle="About ourChat, report a problem"
					onClick={() => open('help')}
				/>
				<div className="my-2 border-t border-conversation-border" />
				<MenuItem
					icon={BiLogOut}
					title="Log out"
					danger
					onClick={() => router.push('/logout')}
				/>
			</div>
		</div>
	);
}
