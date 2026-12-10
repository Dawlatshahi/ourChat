import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import ThemeToggle from '@/ThemeToggle';
import React from 'react';
import { BsChatSquareText, BsChatSquareTextFill } from 'react-icons/bs';
import { IoSettingsOutline, IoSettingsSharp } from 'react-icons/io5';
import { RiChatNewLine } from 'react-icons/ri';
import Avatar from './common/Avatar';

const railButton = (active) =>
	`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${
		active
			? 'bg-accent/15 text-accent'
			: 'text-panel-header-icon hover:bg-background-default-hover'
	}`;

// Thin icon menu on the far left (tablets and desktops).
export default function NavRail({ unreadTotal }) {
	const [{ userInfo, contactsPage, editProfilePage, settingsPage }, dispatch] =
		useStateProvider();
	const onChats = !contactsPage && !editProfilePage && !settingsPage;

	return (
		<nav
			aria-label="Main menu"
			className="hidden h-full w-16 shrink-0 flex-col items-center justify-between border-r border-conversation-border bg-panel-header-background py-3 md:flex"
		>
			<div className="flex flex-col items-center gap-2">
				<button
					className={railButton(onChats)}
					title="Chats"
					aria-label="Chats"
					onClick={() => dispatch({ type: reducerCases.SET_DEFAULT_PAGE })}
				>
					{onChats ? <BsChatSquareTextFill size={20} /> : <BsChatSquareText size={20} />}
					{unreadTotal > 0 && (
						<span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">
							{unreadTotal > 99 ? '99+' : unreadTotal}
						</span>
					)}
				</button>
				<button
					className={railButton(contactsPage)}
					title="New chat (Alt+N)"
					aria-label="New chat"
					onClick={() =>
						contactsPage
							? dispatch({ type: reducerCases.SET_DEFAULT_PAGE })
							: dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE })
					}
				>
					<RiChatNewLine size={21} />
				</button>
			</div>

			<div className="flex flex-col items-center gap-2">
				<ThemeToggle className={railButton(false)} />
				<button
					className={railButton(Boolean(settingsPage))}
					title="Settings (Alt+S)"
					aria-label="Settings"
					onClick={() => dispatch({ type: reducerCases.SET_SETTINGS_PAGE, page: 'main' })}
				>
					{settingsPage ? <IoSettingsSharp size={21} /> : <IoSettingsOutline size={21} />}
				</button>
				<button
					className={`rounded-full ring-2 transition ${
						editProfilePage ? 'ring-accent' : 'ring-transparent hover:ring-accent/40'
					}`}
					title="Profile (Alt+P)"
					aria-label="Profile"
					onClick={() => dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE })}
				>
					<Avatar type="sm" image={userInfo?.profileImage} />
				</button>
			</div>
		</nav>
	);
}
