import { reducerCases } from './constants';

export const initialState = {
	userInfo: undefined,
	newUser: false,
	contactsPage: false,
	messageSearch: false,
	currentChatUser: undefined,
	socket: undefined,
	messages: [],
	userContacts: [],
	videoCall: undefined,
	voiceCall: undefined,
	incomingVoiceCall: undefined,
	incomingVideoCall: undefined,
	onlineUsers: [],
	contactSearch: '',
	filteredContacts: [],
	editProfilePage: false,
	// null, or which settings screen is open: 'main' | 'chats' | 'notifications' | 'shortcuts' | 'help'
	settingsPage: null,
	// userId -> true while that person is typing to us
	typingUsers: {},
	// userId -> ISO date of when they were last online
	lastSeen: {},
	replyTo: undefined,
	editingMessage: undefined,
	contactsLoaded: false,
	messagesLoading: false,
};

const reducer = (state, action) => {
	switch (action.type) {
		case reducerCases.SET_USER_INFO:
			return {
				...state,
				userInfo: action.userInfo,
			};
		case reducerCases.SET_NEW_USER:
			return {
				...state,
				newUser: action.newUser,
			};
		case reducerCases.SET_ALL_CONTACTS_PAGE:
			return {
				...state,
				contactsPage: !state.contactsPage,
				editProfilePage: false,
				settingsPage: null,
			};
		case reducerCases.SET_MESSAGES_SEARCH:
			return {
				...state,
				messageSearch: !state.messageSearch,
			};
		case reducerCases.CHANGE_CURRENT_CHAT_USER: {
			if (action.user) {
				if (state.contactsPage) {
					return {
						...state,
						currentChatUser: action.user,
						messages: [],
					};
				}
				state.socket?.current?.emit('mark-read', {
					id: action.user.id,
					recieverId: state.userInfo.id,
				});
				const clonedContacts = [...state.userContacts];
				const index = clonedContacts.findIndex(
					(contact) => contact.id === action.user.id
				);
				if (index !== -1) {
					clonedContacts[index] = {
						...clonedContacts[index],
						totalUnreadMessages: 0,
					};
				}
				return {
					...state,
					currentChatUser: action.user,
					messageSearch: false,
					messages: [],
					userContacts: clonedContacts,
					replyTo: undefined,
					editingMessage: undefined,
				};
			}
			return state;
		}
		case reducerCases.SET_SOCKET:
			return {
				...state,
				socket: action.socket,
			};
		case reducerCases.ADD_MESSAGE: {
			if (
				state.currentChatUser?.id === action.newMessage.senderId ||
				action?.fromSelf
			) {
				state.socket?.current?.emit('mark-read', {
					id: action.newMessage.senderId,
					recieverId: action.newMessage.recieverId,
				});

				const clonedContacts = [...state.userContacts];
				if (action.newMessage.recieverId === state.userInfo.id) {
					const index = clonedContacts.findIndex(
						(contact) => contact.id === action.newMessage.senderId
					);
					if (index !== -1) {
						const data = clonedContacts[index];
						data.message = action.newMessage.message;
						data.type = action.newMessage.type;
						data.messageId = action.newMessage.id;
						data.messageStatus = action.newMessage.messageStatus;
						data.recieverId = action.newMessage.recieverId;
						data.senderId = action.newMessage.senderId;
						clonedContacts.splice(index, 1);
						clonedContacts.unshift(data);
					}
					return {
						...state,
						messages: [...state.messages, action.newMessage],
						userContacts: clonedContacts,
					};
				} else {
					const index = clonedContacts.findIndex(
						(contact) => contact.id === action.newMessage.recieverId
					);
					if (index !== -1) {
						const data = clonedContacts[index];
						data.message = action.newMessage.message;
						data.type = action.newMessage.type;
						data.messageId = action.newMessage.id;
						data.messageStatus = action.newMessage.messageStatus;
						data.recieverId = action.newMessage.recieverId;
						data.senderId = action.newMessage.senderId;
						clonedContacts.splice(index, 1);
						clonedContacts.unshift(data);
					} else {
						const {
							message,
							type,
							id,
							messageStatus,
							recieverId,
							senderId,
							createdAt,
						} = action.newMessage;
						const data = {
							message,
							type,
							messageId: id,
							messageStatus,
							recieverId,
							senderId,
							createdAt,
							id: action.newMessage.reciever.id,
							name: action.newMessage.reciever.name,
							profilePicture: action.newMessage.reciever.profilePicture,
							totalUnreadMessages: action.fromSelf ? 0 : 1,
						};
						clonedContacts.unshift(data);
					}
					return {
						...state,
						messages: [...state.messages, action.newMessage],
						userContacts: clonedContacts,
					};
				}
			} else {
				const clonedContacts = [...state.userContacts];
				const index = clonedContacts.findIndex(
					(contact) => contact.id === action.newMessage.senderId
				);
				if (index !== -1) {
					const data = clonedContacts[index];
					data.message = action.newMessage.message;
					data.type = action.newMessage.type;
					data.messageId = action.newMessage.id;
					data.messageStatus = action.newMessage.messageStatus;
					data.recieverId = action.newMessage.recieverId;
					data.senderId = action.newMessage.senderId;
					data.totalUnreadMessages += 1;
					clonedContacts.splice(index, 1);
					clonedContacts.unshift(data);
				} else {
					const {
						message,
						type,
						id,
						messageStatus,
						recieverId,
						senderId,
						createdAt,
					} = action.newMessage;
					const data = {
						message,
						type,
						messageId: id,
						messageStatus,
						recieverId,
						senderId,
						createdAt,
						id: action.newMessage.sender.id,
						name: action.newMessage.sender.name,
						profilePicture: action.newMessage.sender.profilePicture,
						totalUnreadMessages: action.fromSelf ? 0 : 1,
					};
					clonedContacts.unshift(data);
				}

				return {
					...state,
					userContacts: clonedContacts,
				};
			}
		}
		case reducerCases.SET_MESSAGES:
			return {
				...state,
				messages: action.messages,
			};
		case reducerCases.SET_USER_CONTACTS:
			return {
				...state,
				userContacts: action.userContacts,
				contactsLoaded: true,
			};
		case reducerCases.SET_VIDEO_CALL:
			return {
				...state,
				videoCall: action.videoCall,
			};
		case reducerCases.SET_VOICE_CALL:
			return {
				...state,
				voiceCall: action.voiceCall,
			};
		case reducerCases.END_CALL:
			return {
				...state,
				videoCall: undefined,
				voiceCall: undefined,
				incomingVoiceCall: undefined,
				incomingVideoCall: undefined,
			};
		case reducerCases.SET_INCOMING_VOICE_CALL:
			return {
				...state,
				incomingVoiceCall: action.incomingVoiceCall,
			};
		case reducerCases.SET_INCOMING_VIDEO_CALL:
			return {
				...state,
				incomingVideoCall: action.incomingVideoCall,
			};
		case reducerCases.SET_EXIT_CHAT:
			return {
				...state,
				currentChatUser: undefined,
				messages: [],
				replyTo: undefined,
				editingMessage: undefined,
				messageSearch: false,
			};
		case reducerCases.SET_MESSAGES_READ: {
			if (state.userInfo.id === action.id) {
				const clonedMessages = [...state.messages];
				const clonedContacts = [...state.userContacts];
				clonedMessages.forEach(
					(msg, index) => (clonedMessages[index].messageStatus = 'read')
				);
				const index = clonedContacts.findIndex(
					(contact) => contact.id === action.recieverId
				);
				if (index !== -1) {
					clonedContacts[index].messageStatus = 'read';
				}
				return {
					...state,
					messages: clonedMessages,
					userContacts: clonedContacts,
				};
			} else {
				return {
					...state,
				};
			}
		}
		case reducerCases.SET_ONLINE_USERS:
			return {
				...state,
				onlineUsers: action.onlineUsers,
			};

		case reducerCases.SET_CONTACT_SEARCH: {
			const filteredContacts = state.userContacts.filter((contact) =>
				contact.name.toLowerCase().includes(action.contactSearch.toLowerCase())
			);
			return {
				...state,
				contactSearch: action.contactSearch,
				filteredContacts,
			};
		}

		case reducerCases.SET_EDIT_PROFILE_PAGE:
			return {
				...state,
				contactsPage: false,
				editProfilePage: true,
				settingsPage: null,
			};
		case reducerCases.SET_SETTINGS_PAGE:
			return {
				...state,
				contactsPage: false,
				editProfilePage: false,
				settingsPage: action.page ?? 'main',
			};
		case reducerCases.SET_DEFAULT_PAGE:
			return {
				...state,
				contactsPage: false,
				editProfilePage: false,
				settingsPage: null,
			};
		case reducerCases.DELETE_MESSAGE:
			return {
				...state,
				messages: state.messages.filter(
					(message) => message.id !== action.messageId
				),
				userContacts: state.userContacts.map((contact) =>
					contact.messageId === action.messageId
						? { ...contact, message: 'Message deleted', type: 'text' }
						: contact
				),
			};
		case reducerCases.UPDATE_MESSAGE:
			return {
				...state,
				messages: state.messages.map((message) =>
					message.id === action.message.id
						? { ...message, ...action.message }
						: message
				),
				userContacts: state.userContacts.map((contact) =>
					contact.messageId === action.message.id &&
					action.message.type === 'text'
						? { ...contact, message: action.message.message }
						: contact
				),
			};
		case reducerCases.SET_TYPING:
			return {
				...state,
				typingUsers: { ...state.typingUsers, [action.userId]: action.isTyping },
			};
		case reducerCases.SET_LAST_SEEN:
			return {
				...state,
				lastSeen: { ...state.lastSeen, [action.userId]: action.lastSeen },
			};
		case reducerCases.SET_REPLY_TO:
			return {
				...state,
				replyTo: action.message,
				editingMessage: undefined,
			};
		case reducerCases.SET_EDITING_MESSAGE:
			return {
				...state,
				editingMessage: action.message,
				replyTo: undefined,
			};
		case reducerCases.SET_CONTACTS_LOADED:
			return { ...state, contactsLoaded: action.value };
		case reducerCases.SET_MESSAGES_LOADING:
			return { ...state, messagesLoading: action.value };

		default:
			return state;
	}
};

export default reducer;
