import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import ThemeToggle from '@/ThemeToggle';
import { useRouter } from 'next/router';
import React, { useState } from 'react';
import { BsThreeDotsVertical } from 'react-icons/bs';
import { RiChatNewLine } from 'react-icons/ri';
import Avatar from '../common/Avatar';
import ContextMenu from '../common/ContextMenu';

const iconButton =
	'flex h-9 w-9 items-center justify-center rounded-full text-panel-header-icon hover:bg-background-default-hover transition';

export default function ChatListHeader() {
	const [{ userInfo }, dispatch] = useStateProvider();
	const router = useRouter();
	const [menu, setMenu] = useState({ visible: false, x: 0, y: 0 });

	const openMenu = (e) => {
		e.preventDefault();
		setMenu({ visible: true, x: e.pageX - 160, y: e.pageY + 8 });
	};

	const menuOptions = [
		{
			name: 'Profile',
			callBack: () => {
				setMenu((m) => ({ ...m, visible: false }));
				dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE });
			},
		},
		{
			name: 'New chat',
			callBack: () => {
				setMenu((m) => ({ ...m, visible: false }));
				dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE });
			},
		},
		{
			name: 'Settings',
			callBack: () => {
				setMenu((m) => ({ ...m, visible: false }));
				dispatch({ type: reducerCases.SET_SETTINGS_PAGE, page: 'main' });
			},
		},
		{
			name: 'Log out',
			callBack: () => {
				setMenu((m) => ({ ...m, visible: false }));
				router.push('/logout');
			},
		},
	];

	return (
		<div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-conversation-border bg-panel-header-background px-4">
			{/* Phones show the profile photo here; larger screens have it in the left menu. */}
			<button
				className="flex min-w-0 items-center gap-3 rounded-full pr-2 hover:opacity-90 md:hidden"
				onClick={() => dispatch({ type: reducerCases.SET_EDIT_PROFILE_PAGE })}
				title="Your profile"
			>
				<Avatar type="sm" image={userInfo?.profileImage} />
			</button>
			<h1 className="flex-1 truncate text-xl font-semibold text-primary-strong">Chats</h1>
			<div className="flex items-center gap-1">
				<span className="md:hidden">
					<ThemeToggle />
				</span>
				<button
					className={iconButton}
					title="New chat"
					aria-label="New chat"
					onClick={() => dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE })}
				>
					<RiChatNewLine size={20} />
				</button>
				<button
					className={iconButton}
					title="Menu"
					aria-label="Menu"
					onClick={openMenu}
					id="context-opener"
				>
					<BsThreeDotsVertical size={18} className="pointer-events-none" />
				</button>
				{menu.visible && (
					<ContextMenu
						options={menuOptions}
						coordinates={{ x: menu.x, y: menu.y }}
						contextMenu={menu.visible}
						setContextMenu={(v) => setMenu((m) => ({ ...m, visible: v }))}
					/>
				)}
			</div>
		</div>
	);
}
