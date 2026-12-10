import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import {
	ADD_IMAGE_MESSAGE_ROUTE,
	ADD_MESSAGE_ROUTE,
	EDIT_MESSAGE_ROUTE,
} from '@/utils/ApiRoutes';
import { useSettings } from '@/utils/settings';
import axios from 'axios';
import EmojiPicker from 'emoji-picker-react';
import dynamic from 'next/dynamic';
import React, { useEffect, useRef, useState } from 'react';
import { BsEmojiSmile, BsPencil, BsReply } from 'react-icons/bs';
import { FaMicrophone } from 'react-icons/fa';
import { ImAttachment } from 'react-icons/im';
import { IoClose } from 'react-icons/io5';
import { MdSend } from 'react-icons/md';
import { toast } from 'react-toastify';

const CaptureAudio = dynamic(() => import('@/components/common/CaptureAudio'), {
	ssr: false,
});

const MAX_LENGTH = 5000;
const MAX_IMAGE_MB = 5;

const iconButton =
	'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-panel-header-icon hover:bg-background-default-hover transition disabled:opacity-50';

const previewText = (message) => {
	if (message.type === 'image') return '📷 Photo';
	if (message.type === 'audio') return '🎤 Voice message';
	return message.message;
};

export default function MessageBar() {
	const [{ socket, currentChatUser, userInfo, replyTo, editingMessage }, dispatch] =
		useStateProvider();
	const [message, setMessage] = useState('');
	const [showEmojiPicker, setShowEmojiPicker] = useState(false);
	const [showAudioRecorder, setShowAudioRecorder] = useState(false);
	const [uploading, setUploading] = useState(false);
	const inputRef = useRef(null);
	const { enterToSend } = useSettings();
	const fileRef = useRef(null);
	const emojiRef = useRef(null);
	const typingTimeout = useRef(null);
	const isTyping = useRef(false);

	const isDark =
		typeof document !== 'undefined' &&
		document.documentElement.classList.contains('dark');

	// Tell the other person we're typing; stop after 2 seconds of no typing.
	const sendTyping = (value) => {
		if (!socket?.current || !currentChatUser) return;
		if (value !== isTyping.current) {
			isTyping.current = value;
			socket.current.emit('typing', { to: currentChatUser.id, isTyping: value });
		}
	};

	const onChange = (value) => {
		setMessage(value);
		if (editingMessage) return;
		sendTyping(Boolean(value));
		clearTimeout(typingTimeout.current);
		typingTimeout.current = setTimeout(() => sendTyping(false), 2000);
	};

	// Reset when switching chats.
	useEffect(() => {
		setMessage('');
		setShowAudioRecorder(false);
		return () => sendTyping(false);
	}, [currentChatUser?.id]);

	// Fill the box when editing; focus it when replying.
	useEffect(() => {
		if (editingMessage) setMessage(editingMessage.message);
		if (editingMessage || replyTo) inputRef.current?.focus();
	}, [editingMessage, replyTo]);

	// Close the emoji picker when clicking elsewhere.
	useEffect(() => {
		const onClick = (e) => {
			if (e.target.closest?.('#emoji-open')) return;
			if (emojiRef.current && !emojiRef.current.contains(e.target)) {
				setShowEmojiPicker(false);
			}
		};
		document.addEventListener('click', onClick);
		return () => document.removeEventListener('click', onClick);
	}, []);

	const cancelReplyOrEdit = () => {
		if (editingMessage) setMessage('');
		dispatch({ type: reducerCases.SET_REPLY_TO, message: undefined });
	};

	const saveEdit = async (text) => {
		try {
			const { data } = await axios.patch(`${EDIT_MESSAGE_ROUTE}/${editingMessage.id}`, {
				message: text,
			});
			dispatch({ type: reducerCases.UPDATE_MESSAGE, message: data.message });
			dispatch({ type: reducerCases.SET_EDITING_MESSAGE, message: undefined });
			setMessage('');
		} catch (err) {
			toast.error(err.response?.data || 'Could not edit the message.');
		}
	};

	// Shrink the box back to one line once it is cleared.
	useEffect(() => {
		if (!message && inputRef.current) inputRef.current.style.height = '';
	}, [message]);

	const sendMessage = async () => {
		const text = message.trim();
		if (!text) return;
		if (editingMessage) return saveEdit(text);

		const reply = replyTo;
		setMessage('');
		sendTyping(false);
		dispatch({ type: reducerCases.SET_REPLY_TO, message: undefined });
		try {
			const { data } = await axios.post(ADD_MESSAGE_ROUTE, {
				to: currentChatUser.id,
				message: text,
				replyToId: reply?.id,
			});
			socket.current.emit('send-msg', { to: currentChatUser.id, message: data.message });
			dispatch({
				type: reducerCases.ADD_MESSAGE,
				newMessage: { ...data.message },
				fromSelf: true,
			});
		} catch (err) {
			console.error('Error sending message:', err);
			setMessage(text);
			if (reply) dispatch({ type: reducerCases.SET_REPLY_TO, message: reply });
			toast.error(err.response?.data || 'Message could not be sent.');
		}
	};

	const sendImage = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = '';
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			toast.error('Please choose an image file.');
			return;
		}
		if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
			toast.error(`Images can be up to ${MAX_IMAGE_MB} MB.`);
			return;
		}
		setUploading(true);
		try {
			const formData = new FormData();
			formData.append('image', file);
			const { data } = await axios.post(ADD_IMAGE_MESSAGE_ROUTE, formData, {
				params: { to: currentChatUser.id },
			});
			socket.current.emit('send-msg', { to: currentChatUser.id, message: data.message });
			dispatch({
				type: reducerCases.ADD_MESSAGE,
				newMessage: { ...data.message },
				fromSelf: true,
			});
		} catch (err) {
			console.error(err);
			toast.error(err.response?.data?.msg || 'Image could not be sent.');
		} finally {
			setUploading(false);
		}
	};

	const banner = editingMessage || replyTo;

	return (
		<div className="relative z-10 shrink-0 border-t border-conversation-border bg-panel-header-background">
			{banner && (
				<div className="flex items-center gap-3 border-b border-conversation-border px-4 py-2">
					{editingMessage ? (
						<BsPencil className="shrink-0 text-accent" />
					) : (
						<BsReply className="shrink-0 text-accent" />
					)}
					<div className="min-w-0 flex-1 border-l-4 border-accent pl-3">
						<p className="text-xs font-medium text-accent">
							{editingMessage
								? 'Editing message'
								: `Replying to ${replyTo.senderId === userInfo.id ? 'yourself' : currentChatUser.name}`}
						</p>
						<p className="truncate text-sm text-secondary">{previewText(banner)}</p>
					</div>
					<button className={iconButton} onClick={cancelReplyOrEdit} aria-label="Cancel">
						<IoClose size={18} />
					</button>
				</div>
			)}

			<div className="flex min-h-[64px] items-end gap-1 px-2 py-2.5 sm:gap-2 sm:px-4">
				{showAudioRecorder ? (
					<CaptureAudio hide={setShowAudioRecorder} />
				) : (
					<>
						<button
							id="emoji-open"
							className={iconButton}
							title="Emoji"
							aria-label="Emoji"
							onClick={() => setShowEmojiPicker((v) => !v)}
						>
							<BsEmojiSmile size={20} />
						</button>
						{showEmojiPicker && (
							<div className="absolute bottom-20 left-2 z-40 sm:left-4" ref={emojiRef}>
								<EmojiPicker
									onEmojiClick={(emoji) => onChange(message + emoji.emoji)}
									theme={isDark ? 'dark' : 'light'}
									lazyLoadEmojis
								/>
							</div>
						)}
						{!editingMessage && (
							<button
								className={iconButton}
								title="Send a photo"
								aria-label="Send a photo"
								disabled={uploading}
								onClick={() => fileRef.current?.click()}
							>
								{uploading ? (
									<span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
								) : (
									<ImAttachment size={18} />
								)}
							</button>
						)}
						<input ref={fileRef} type="file" accept="image/*" hidden onChange={sendImage} />

						<textarea
							ref={inputRef}
							rows={1}
							placeholder={editingMessage ? 'Edit your message' : 'Type a message'}
							className="custom-scrollbar max-h-32 min-h-[44px] w-full min-w-0 resize-none rounded-3xl border border-transparent bg-input-background px-5 py-3 text-sm leading-5 text-primary-strong placeholder:text-secondary focus:border-accent/50 focus:outline-none"
							value={message}
							maxLength={MAX_LENGTH}
							onChange={(e) => {
								onChange(e.target.value);
								// Grow with the text, up to max-h-32, then scroll.
								e.target.style.height = 'auto';
								e.target.style.height = `${e.target.scrollHeight}px`;
							}}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
									const send = enterToSend
										? !e.shiftKey
										: e.metaKey || e.ctrlKey;
									if (send) {
										e.preventDefault();
										sendMessage();
									}
								}
								if (e.key === 'Escape' && banner) {
									e.stopPropagation(); // don't also close the chat
									cancelReplyOrEdit();
								}
							}}
						/>

						{message.trim().length || editingMessage ? (
							<button
								onClick={sendMessage}
								title={editingMessage ? 'Save' : 'Send'}
								aria-label={editingMessage ? 'Save' : 'Send'}
								className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow transition hover:bg-accent-strong"
							>
								<MdSend size={20} />
							</button>
						) : (
							<button
								className={iconButton}
								title="Record a voice message"
								aria-label="Record a voice message"
								onClick={() => setShowAudioRecorder(true)}
							>
								<FaMicrophone size={18} />
							</button>
						)}
					</>
				)}
			</div>
		</div>
	);
}
