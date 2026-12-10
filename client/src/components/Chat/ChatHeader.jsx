import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { formatLastSeen } from '@/utils/lastSeen';
import React, { useState } from 'react';
import { BiSearchAlt2 } from 'react-icons/bi';
import { BsThreeDotsVertical } from 'react-icons/bs';
import { IoArrowBack, IoVideocam } from 'react-icons/io5';
import { MdCall } from 'react-icons/md';
import Avatar from '../common/Avatar';
import ContextMenu from '../common/ContextMenu';

const iconButton =
	'flex h-9 w-9 items-center justify-center rounded-full text-panel-header-icon hover:bg-background-default-hover transition';

export default function ChatHeader() {
	const [{ currentChatUser, onlineUsers, typingUsers, lastSeen }, dispatch] =
		useStateProvider();
	const [menu, setMenu] = useState({ visible: false, x: 0, y: 0 });

	const isOnline = onlineUsers.includes(currentChatUser.id);
	const isTyping = typingUsers[currentChatUser.id];
	const seen = lastSeen[currentChatUser.id] || currentChatUser.lastSeen;

	let status = formatLastSeen(seen);
	if (isOnline) status = 'online';
	if (isTyping) status = 'typing…';

	const startCall = (callType) => {
		const call = {
			...currentChatUser,
			type: 'out-going',
			callType,
			roomId: Date.now(),
		};
		if (callType === 'video') {
			dispatch({ type: reducerCases.SET_VIDEO_CALL, videoCall: call });
		} else {
			dispatch({ type: reducerCases.SET_VOICE_CALL, voiceCall: call });
		}
	};

	const closeChat = () => dispatch({ type: reducerCases.SET_EXIT_CHAT });

	return (
		<div className="relative z-10 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-conversation-border bg-panel-header-background px-2 sm:px-4">
			<div className="flex min-w-0 items-center gap-2 sm:gap-3">
				<button className={`${iconButton} md:hidden`} onClick={closeChat} aria-label="Back to chats">
					<IoArrowBack size={20} />
				</button>
				<div className="relative shrink-0">
					<Avatar type="sm" image={currentChatUser?.profilePicture} />
					{isOnline && (
						<span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-panel-header-background bg-online" />
					)}
				</div>
				<div className="flex min-w-0 flex-col">
					<span className="truncate font-medium text-primary-strong">
						{currentChatUser?.name}
					</span>
					<span className={`truncate text-xs ${isTyping ? 'text-accent' : isOnline ? 'text-online' : 'text-secondary'}`}>
						{status}
					</span>
				</div>
			</div>
			<div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
				<button className={iconButton} title="Voice call" aria-label="Voice call" onClick={() => startCall('audio')}>
					<MdCall size={18} />
				</button>
				<button className={iconButton} title="Video call" aria-label="Video call" onClick={() => startCall('video')}>
					<IoVideocam size={18} />
				</button>
				<button
					className={iconButton}
					title="Search messages"
					aria-label="Search messages"
					onClick={() => dispatch({ type: reducerCases.SET_MESSAGES_SEARCH })}
				>
					<BiSearchAlt2 size={18} />
				</button>
				<button
					className={iconButton}
					title="Menu"
					aria-label="Menu"
					id="context-opener"
					onClick={(e) => setMenu({ visible: true, x: e.pageX - 160, y: e.pageY + 8 })}
				>
					<BsThreeDotsVertical size={16} className="pointer-events-none" />
				</button>
				{menu.visible && (
					<ContextMenu
						options={[
							{
								name: 'Close chat',
								callBack: () => {
									setMenu((m) => ({ ...m, visible: false }));
									closeChat();
								},
							},
						]}
						coordinates={{ x: menu.x, y: menu.y }}
						contextMenu={menu.visible}
						setContextMenu={(v) => setMenu((m) => ({ ...m, visible: v }))}
					/>
				)}
			</div>
		</div>
	);
}
