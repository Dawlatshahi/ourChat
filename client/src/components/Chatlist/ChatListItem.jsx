import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { calculateTime } from '@/utils/CalculateTime';
import React from 'react';
import { FaCamera, FaMicrophone } from 'react-icons/fa';
import Avatar from '../common/Avatar';
import MessageStatus from '../common/MessageStatus';

export default function ChatListItem({ data, isContactPage = false }) {
	const [{ userInfo, currentChatUser, onlineUsers, typingUsers }, dispatch] =
		useStateProvider();

	const contactId = isContactPage
		? data.id
		: userInfo.id === data.senderId
		? data.recieverId
		: data.senderId;
	const isActive = !isContactPage && currentChatUser?.id === contactId;
	const isOnline = onlineUsers.includes(contactId);
	const isTyping = !isContactPage && typingUsers[contactId];
	const unread = data.totalUnreadMessages > 0;

	const handleClick = () => {
		if (isActive) return;
		if (!isContactPage) {
			dispatch({
				type: reducerCases.CHANGE_CURRENT_CHAT_USER,
				user: {
					name: data.name,
					about: data.about,
					profilePicture: data.profilePicture,
					email: data.email,
					lastSeen: data.lastSeen,
					id: contactId,
				},
			});
		} else {
			dispatch({ type: reducerCases.CHANGE_CURRENT_CHAT_USER, user: { ...data } });
			dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE });
		}
	};

	const preview = () => {
		if (isTyping) return <span className="text-accent">typing…</span>;
		if (isContactPage) return data.about || ' ';
		return (
			<span className="flex min-w-0 items-center gap-1">
				{data.senderId === userInfo.id && (
					<MessageStatus messageStatus={data.messageStatus} />
				)}
				{data.type === 'text' && <span className="truncate">{data.message}</span>}
				{data.type === 'audio' && (
					<>
						<FaMicrophone className="shrink-0" /> Voice message
					</>
				)}
				{data.type === 'image' && (
					<>
						<FaCamera className="shrink-0" /> Photo
					</>
				)}
			</span>
		);
	};

	return (
		<button
			onClick={handleClick}
			className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
				isActive ? 'bg-background-default-hover' : 'hover:bg-background-default-hover'
			}`}
		>
			<div className="relative shrink-0">
				<Avatar type="lg" image={data?.profilePicture} />
				{isOnline && (
					<span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-search-input-container-background bg-online" />
				)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col border-b border-conversation-border pb-2.5 pt-1">
				<div className="flex items-baseline justify-between gap-2">
					<span className="truncate font-medium text-primary-strong">{data?.name}</span>
					{!isContactPage && (
						<span className={`shrink-0 text-xs ${unread ? 'font-semibold text-accent' : 'text-secondary'}`}>
							{calculateTime(data.createdAt)}
						</span>
					)}
				</div>
				<div className="flex items-center justify-between gap-2 text-sm text-secondary">
					<div className="min-w-0 truncate">{preview()}</div>
					{unread && (
						<span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white">
							{data.totalUnreadMessages}
						</span>
					)}
				</div>
			</div>
		</button>
	);
}
