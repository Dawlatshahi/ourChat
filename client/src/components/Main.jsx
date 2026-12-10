import { onAuthStateChanged } from 'firebase/auth';
import Head from 'next/head';
import { useRouter } from 'next/router';
import React, { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';

import Chat from '@/components/Chat/Chat';
import ChatList from '@/components/Chatlist/ChatList';
import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { CHECK_USER_ROUTE, GET_MESSAGES_ROUTE, HOST } from '@/utils/ApiRoutes';
import { getIdToken } from '@/utils/authToken';
import { firebaseAuth } from '@/utils/FirebaseConfig';
import { notifyNewMessage, requestNotificationPermission } from '@/utils/notify';
import axios from 'axios';
import VideoCall from './Call/VideoCall';
import VoiceCall from './Call/VoiceCall';
import SearchMessages from './Chat/SearchMessages';
import Empty from './Empty';
import NavRail from './NavRail';
import IncomingCall from './common/IncomingCall';
import IncomingVideoCall from './common/IncomingVideoCall';

export default function Main() {
	const [state, dispatch] = useStateProvider();
	const {
		userInfo,
		currentChatUser,
		videoCall,
		voiceCall,
		incomingVoiceCall,
		incomingVideoCall,
		messageSearch,
		userContacts,
	} = state;
	const router = useRouter();
	const socket = useRef();

	// Socket handlers are created once, so they read the latest state from here.
	const stateRef = useRef(state);
	stateRef.current = state;

	// Load the logged-in user's profile once Firebase restores the session.
	useEffect(() => {
		const unsubscribe = onAuthStateChanged(firebaseAuth, async (currentUser) => {
			if (!currentUser) {
				router.push('/login');
				return;
			}
			if (userInfo?.id) return;
			try {
				// The server reads the email from the login token.
				const { data } = await axios.post(CHECK_USER_ROUTE);
				if (!data.status) {
					// Logged in with Google but no profile yet: finish onboarding.
					dispatch({ type: reducerCases.SET_NEW_USER, newUser: true });
					dispatch({
						type: reducerCases.SET_USER_INFO,
						userInfo: {
							name: currentUser.displayName,
							email: currentUser.email,
							profileImage: currentUser.photoURL,
							status: 'Available',
						},
					});
					router.push('/onboarding');
					return;
				}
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
			} catch (err) {
				console.error('Could not load your profile:', err);
				toast.error('Could not reach the server. Is it running?');
			}
		});
		return unsubscribe;
	}, [userInfo?.id]);

	// Ask for notification permission after the first click (browsers require a user action).
	useEffect(() => {
		const ask = () => requestNotificationPermission();
		document.addEventListener('click', ask, { once: true });
		return () => document.removeEventListener('click', ask);
	}, []);

	// One socket per logged-in user. All listeners live on that socket and
	// everything is cleaned up when the user changes or the page unmounts.
	useEffect(() => {
		if (!userInfo?.id) return;

		const s = io(HOST, {
			// The server identifies the user from this token.
			auth: async (cb) => cb({ token: await getIdToken() }),
		});
		socket.current = s;
		dispatch({ type: reducerCases.SET_SOCKET, socket });

		s.on('connect_error', (err) => {
			console.warn('Socket connection failed:', err.message);
		});

		s.on('msg-recieve', (data) => {
			const message = data.message;
			dispatch({ type: reducerCases.SET_TYPING, userId: message.senderId, isTyping: false });
			dispatch({ type: reducerCases.ADD_MESSAGE, newMessage: { ...message } });

			const { currentChatUser: openChat } = stateRef.current;
			if (document.hidden || openChat?.id !== message.senderId) {
				notifyNewMessage(message);
			}
		});

		s.on('message-deleted', ({ id }) => {
			dispatch({ type: reducerCases.DELETE_MESSAGE, messageId: id });
		});

		s.on('message-updated', (message) => {
			dispatch({ type: reducerCases.UPDATE_MESSAGE, message });
		});

		s.on('typing', ({ from, isTyping }) => {
			dispatch({ type: reducerCases.SET_TYPING, userId: from, isTyping });
		});

		s.on('user-last-seen', ({ userId, lastSeen }) => {
			dispatch({ type: reducerCases.SET_LAST_SEEN, userId, lastSeen });
			dispatch({ type: reducerCases.SET_TYPING, userId, isTyping: false });
		});

		s.on('online-users', ({ onlineUsers }) => {
			dispatch({ type: reducerCases.SET_ONLINE_USERS, onlineUsers });
		});

		s.on('mark-read-recieve', ({ id, recieverId }) => {
			dispatch({ type: reducerCases.SET_MESSAGES_READ, id, recieverId });
		});

		s.on('incoming-voice-call', ({ from, roomId, callType }) => {
			// Already busy on a call: turn the new one down straight away.
			const busy = stateRef.current;
			if (busy.voiceCall || busy.videoCall || busy.incomingVoiceCall || busy.incomingVideoCall) {
				s.emit('reject-voice-call', { from: from.id });
				return;
			}
			dispatch({
				type: reducerCases.SET_INCOMING_VOICE_CALL,
				incomingVoiceCall: { ...from, roomId, callType },
			});
		});

		s.on('voice-call-rejected', () => {
			if (stateRef.current.voiceCall) toast.info('Call declined.');
			dispatch({ type: reducerCases.SET_INCOMING_VOICE_CALL, incomingVoiceCall: undefined });
			dispatch({ type: reducerCases.SET_VOICE_CALL, voiceCall: undefined });
		});

		s.on('incoming-video-call', ({ from, roomId, callType }) => {
			// Already busy on a call: turn the new one down straight away.
			const busy = stateRef.current;
			if (busy.voiceCall || busy.videoCall || busy.incomingVoiceCall || busy.incomingVideoCall) {
				s.emit('reject-video-call', { from: from.id });
				return;
			}
			dispatch({
				type: reducerCases.SET_INCOMING_VIDEO_CALL,
				incomingVideoCall: { ...from, roomId, callType },
			});
		});

		s.on('video-call-rejected', () => {
			if (stateRef.current.videoCall) toast.info('Call declined.');
			dispatch({ type: reducerCases.SET_INCOMING_VIDEO_CALL, incomingVideoCall: undefined });
			dispatch({ type: reducerCases.SET_VIDEO_CALL, videoCall: undefined });
		});

		// The caller hung up while the call was still ringing here.
		s.on('call-ended', ({ from }) => {
			const { incomingVoiceCall: voice, incomingVideoCall: video } = stateRef.current;
			const ringing = voice?.id === from ? voice : video?.id === from ? video : null;
			if (ringing) {
				toast.info(`Missed call from ${ringing.name}`);
				dispatch({ type: reducerCases.END_CALL });
			}
		});

		const offline = () => {
			toast.info('That person is offline right now.');
			dispatch({ type: reducerCases.END_CALL });
		};
		s.on('voice-call-offline', offline);
		s.on('video-call-offline', offline);

		return () => {
			s.disconnect();
		};
	}, [userInfo?.id]);

	// Load the conversation whenever a chat is opened.
	useEffect(() => {
		if (!currentChatUser?.id) return;
		let cancelled = false;
		dispatch({ type: reducerCases.SET_MESSAGES_LOADING, value: true });
		axios
			.get(`${GET_MESSAGES_ROUTE}/${currentChatUser.id}`)
			.then(({ data: { messages } }) => {
				if (!cancelled) dispatch({ type: reducerCases.SET_MESSAGES, messages });
			})
			.catch((err) => {
				console.error(err);
				toast.error('Could not load messages.');
			})
			.finally(() => {
				if (!cancelled) dispatch({ type: reducerCases.SET_MESSAGES_LOADING, value: false });
			});
		return () => {
			cancelled = true;
		};
	}, [currentChatUser?.id]);

	// Keyboard shortcuts (listed in Settings > Keyboard shortcuts).
	useEffect(() => {
		const onKey = (e) => {
			const s = stateRef.current;
			if (s.videoCall || s.voiceCall) return;
			const mod = e.metaKey || e.ctrlKey;
			if (e.altKey && !mod) {
				const action = {
					KeyN: { type: reducerCases.SET_ALL_CONTACTS_PAGE },
					KeyS: { type: reducerCases.SET_SETTINGS_PAGE, page: 'main' },
					KeyP: { type: reducerCases.SET_EDIT_PROFILE_PAGE },
				}[e.code];
				if (!action) return;
				e.preventDefault();
				// "New chat" toggles, so only open it when it is closed.
				if (action.type === reducerCases.SET_ALL_CONTACTS_PAGE && s.contactsPage) return;
				dispatch(action);
				return;
			}
			if (mod && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				dispatch({ type: reducerCases.SET_DEFAULT_PAGE });
				setTimeout(() => document.getElementById('chat-search')?.focus(), 0);
				return;
			}
			if (e.key === 'Escape') {
				if (s.contactsPage || s.editProfilePage || s.settingsPage) {
					dispatch({ type: reducerCases.SET_DEFAULT_PAGE });
				} else if (s.messageSearch) {
					dispatch({ type: reducerCases.SET_MESSAGES_SEARCH });
				} else if (s.currentChatUser) {
					dispatch({ type: reducerCases.SET_EXIT_CHAT });
				}
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	const unreadTotal = userContacts.reduce(
		(sum, contact) => sum + (contact.totalUnreadMessages || 0),
		0
	);

	const inCall = Boolean(videoCall || voiceCall);

	return (
		<>
			<Head>
				<title>{unreadTotal ? `(${unreadTotal}) ourChat` : 'ourChat'}</title>
			</Head>
			<div className="h-[100dvh] w-full overflow-hidden bg-app">
				{incomingVoiceCall && <IncomingCall />}
				{incomingVideoCall && <IncomingVideoCall />}

				{videoCall && (
					<div className="h-full w-full overflow-hidden">
						<VideoCall />
					</div>
				)}
				{voiceCall && (
					<div className="h-full w-full overflow-hidden">
						<VoiceCall />
					</div>
				)}

				{!inCall && (
					<div className="flex h-full w-full">
					<NavRail unreadTotal={unreadTotal} />
					<div className="grid h-full min-w-0 flex-1 grid-cols-1 md:grid-cols-main">
						{/* On phones show either the list or the open chat; on larger screens both. */}
						<div
							className={`h-full min-h-0 ${currentChatUser ? 'hidden md:block' : 'block'}`}
						>
							<ChatList />
						</div>
						<div
							className={`h-full min-h-0 ${currentChatUser ? 'flex' : 'hidden md:flex'}`}
						>
							<div className={`h-full min-w-0 ${messageSearch ? 'hidden lg:flex lg:flex-1' : 'flex flex-1'}`}>
								{currentChatUser ? <Chat /> : <Empty />}
							</div>
							{messageSearch && currentChatUser && (
								<div className="h-full w-full lg:w-96 lg:shrink-0">
									<SearchMessages />
								</div>
							)}
						</div>
					</div>
					</div>
				)}
			</div>
		</>
	);
}
