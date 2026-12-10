import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { DELETE_MESSAGE_ROUTE, REACT_MESSAGE_ROUTE } from '@/utils/ApiRoutes';
import { calculateTime } from '@/utils/CalculateTime';
import axios from 'axios';
import dynamic from 'next/dynamic';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BsEmojiSmile, BsPencil, BsReply, BsTrash } from 'react-icons/bs';
import { toast } from 'react-toastify';
import MessageStatus from '../common/MessageStatus';
import { MessagesSkeleton } from '../common/Skeleton';
import ImageMessage from './ImageMessage';

const VoiceMessage = dynamic(() => import('@/components/Chat/VoiceMessage'), {
	ssr: false,
});

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// "Today", "Yesterday" or a date like "Mon, 8 Dec 2026".
const dayLabel = (date) => {
	const d = new Date(date);
	const today = new Date();
	const yesterday = new Date();
	yesterday.setDate(today.getDate() - 1);
	if (d.toDateString() === today.toDateString()) return 'Today';
	if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
	return d.toLocaleDateString(undefined, {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});
};

const previewText = (message) => {
	if (!message) return 'Message deleted';
	if (message.type === 'image') return '📷 Photo';
	if (message.type === 'audio') return '🎤 Voice message';
	return message.message;
};

const actionButton =
	'flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:bg-background-default-hover hover:text-primary-strong';

export default function ChatContainer() {
	const [{ messages, currentChatUser, userInfo, messagesLoading }, dispatch] =
		useStateProvider();
	const containerRef = useRef(null);
	const nearBottom = useRef(true);
	const [activeId, setActiveId] = useState(null); // message showing its actions (tap on phones)
	const [pickerFor, setPickerFor] = useState(null); // message showing the emoji picker

	// Track whether the user is reading older messages.
	const onScroll = () => {
		const el = containerRef.current;
		if (!el) return;
		nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
	};

	// Jump to the newest message when a chat opens, then follow new messages
	// unless the user scrolled up.
	useLayoutEffect(() => {
		nearBottom.current = true;
	}, [currentChatUser?.id]);

	useEffect(() => {
		const el = containerRef.current;
		if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
	}, [messages, messagesLoading]);

	useEffect(() => {
		const close = () => setPickerFor(null);
		window.addEventListener('click', close);
		return () => window.removeEventListener('click', close);
	}, []);

	const deleteMessage = async (messageId) => {
		try {
			await axios.delete(`${DELETE_MESSAGE_ROUTE}/${messageId}`);
			dispatch({ type: reducerCases.DELETE_MESSAGE, messageId });
		} catch (error) {
			toast.error(error.response?.data || 'Could not delete the message.');
		}
	};

	const confirmDelete = (messageId) => {
		toast(
			({ closeToast }) => (
				<div className="flex items-center justify-between gap-3">
					<span className="text-sm">Delete this message for everyone?</span>
					<div className="flex gap-2">
						<button
							className="rounded-md bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600"
							onClick={() => {
								deleteMessage(messageId);
								closeToast();
							}}
						>
							Delete
						</button>
						<button
							className="rounded-md px-3 py-1 text-sm hover:bg-black/10"
							onClick={closeToast}
						>
							Cancel
						</button>
					</div>
				</div>
			),
			{ autoClose: false, closeOnClick: false }
		);
	};

	const react = async (messageId, emoji) => {
		setPickerFor(null);
		try {
			const { data } = await axios.post(`${REACT_MESSAGE_ROUTE}/${messageId}`, { emoji });
			dispatch({ type: reducerCases.UPDATE_MESSAGE, message: data.message });
		} catch (error) {
			toast.error(error.response?.data || 'Could not add the reaction.');
		}
	};

	const scrollToMessage = (id) => {
		const el = document.getElementById(`msg-${id}`);
		if (!el) return;
		el.scrollIntoView({ behavior: 'smooth', block: 'center' });
		el.classList.add('ring-2', 'ring-accent');
		setTimeout(() => el.classList.remove('ring-2', 'ring-accent'), 1200);
	};

	if (messagesLoading && !messages.length) {
		return (
			<div className="relative z-10 min-h-0 flex-1 overflow-hidden">
				<MessagesSkeleton />
			</div>
		);
	}

	return (
		<div
			ref={containerRef}
			onScroll={onScroll}
			className="relative z-10 min-h-0 flex-1 overflow-y-auto custom-scrollbar"
		>
			<div className="mx-auto flex max-w-4xl flex-col gap-1 px-3 py-4 sm:px-8">
				{!messages.length && (
					<div className="mx-auto mt-10 max-w-xs rounded-xl bg-surface/80 px-4 py-3 text-center text-sm text-secondary shadow-sm backdrop-blur">
						No messages yet. Say hi to {currentChatUser.name}! 👋
					</div>
				)}

				{messages.map((message, index) => {
					const mine = message.senderId === userInfo.id;
					const prev = messages[index - 1];
					const newDay =
						!prev ||
						new Date(message.createdAt).toDateString() !==
							new Date(prev.createdAt).toDateString();
					const reactions = Object.entries(message.reactions || {});
					const showActions = activeId === message.id;

					return (
						<React.Fragment key={message.id ?? index}>
							{newDay && (
								<div className="my-3 flex justify-center">
									<span className="rounded-full bg-surface/90 px-3 py-1 text-xs font-medium text-secondary shadow-sm backdrop-blur">
										{dayLabel(message.createdAt)}
									</span>
								</div>
							)}

							<div className={`group flex items-center gap-1 ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
								<div
									id={`msg-${message.id}`}
									onClick={() => setActiveId(showActions ? null : message.id)}
									className={`relative max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm transition sm:max-w-[65%] ${
										mine
											? 'rounded-br-md bg-outgoing-background text-primary-strong'
											: 'rounded-bl-md bg-incoming-background text-primary-strong'
									} ${reactions.length ? 'mb-3' : ''}`}
								>
									{message.replyToId && (
										<button
											onClick={(e) => {
												e.stopPropagation();
												if (message.replyTo) scrollToMessage(message.replyTo.id);
											}}
											className="mb-1.5 block w-full rounded-lg border-l-4 border-accent bg-black/5 px-2 py-1 text-left text-xs dark:bg-white/5"
										>
											<span className="block font-medium text-accent">
												{message.replyTo?.senderId === userInfo.id ? 'You' : currentChatUser.name}
											</span>
											<span className="line-clamp-2 text-secondary">{previewText(message.replyTo)}</span>
										</button>
									)}

									{message.type === 'text' && (
										<span className="whitespace-pre-wrap break-words">{message.message}</span>
									)}
									{message.type === 'image' && <ImageMessage message={message} />}
									{message.type === 'audio' && <VoiceMessage message={message} />}

									<div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-bubble-meta">
										{message.editedAt && <span className="italic">edited</span>}
										<span>{calculateTime(message.createdAt)}</span>
										{mine && <MessageStatus messageStatus={message.messageStatus} />}
									</div>

									{reactions.length > 0 && (
										<div className={`absolute -bottom-3.5 flex gap-0.5 ${mine ? 'right-2' : 'left-2'}`}>
											{reactions.map(([emoji, users]) => (
												<button
													key={emoji}
													onClick={(e) => {
														e.stopPropagation();
														react(message.id, emoji);
													}}
													className={`flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-xs shadow-sm ${
														users.includes(userInfo.id)
															? 'border-accent bg-surface'
															: 'border-conversation-border bg-surface'
													}`}
												>
													{emoji}
													{users.length > 1 && <span className="text-secondary">{users.length}</span>}
												</button>
											))}
										</div>
									)}
								</div>

								{/* Actions: on hover (desktop) or after a tap (phones) */}
								<div
									className={`relative flex items-center gap-0.5 transition ${
										showActions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
									}`}
								>
									<button
										className={actionButton}
										title="React"
										aria-label="React"
										onClick={(e) => {
											e.stopPropagation();
											setPickerFor(pickerFor === message.id ? null : message.id);
										}}
									>
										<BsEmojiSmile size={14} />
									</button>
									<button
										className={actionButton}
										title="Reply"
										aria-label="Reply"
										onClick={() => dispatch({ type: reducerCases.SET_REPLY_TO, message })}
									>
										<BsReply size={15} />
									</button>
									{mine && message.type === 'text' && (
										<button
											className={actionButton}
											title="Edit"
											aria-label="Edit"
											onClick={() => dispatch({ type: reducerCases.SET_EDITING_MESSAGE, message })}
										>
											<BsPencil size={13} />
										</button>
									)}
									{mine && (
										<button
											className={`${actionButton} hover:!text-red-500`}
											title="Delete"
											aria-label="Delete"
											onClick={() => confirmDelete(message.id)}
										>
											<BsTrash size={13} />
										</button>
									)}

									{pickerFor === message.id && (
										<div
											onClick={(e) => e.stopPropagation()}
											className={`absolute bottom-9 z-30 flex gap-1 rounded-full border border-conversation-border bg-dropdown-background px-2 py-1 shadow-xl ${
												mine ? 'right-0' : 'left-0'
											}`}
										>
											{REACTIONS.map((emoji) => (
												<button
													key={emoji}
													onClick={() => react(message.id, emoji)}
													className="rounded-full p-1 text-lg transition hover:scale-125"
												>
													{emoji}
												</button>
											))}
										</div>
									)}
								</div>
							</div>
						</React.Fragment>
					);
				})}
			</div>
		</div>
	);
}
