import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { GET_INITIAL_CONTACTS_ROUTE } from '@/utils/ApiRoutes';
import axios from 'axios';
import React, { useEffect } from 'react';
import { RiChatNewLine } from 'react-icons/ri';
import { ChatListSkeleton } from '../common/Skeleton';
import ChatListItem from './ChatListItem';

export default function List() {
	const [
		{ userInfo, userContacts, filteredContacts, contactSearch, contactsLoaded },
		dispatch,
	] = useStateProvider();

	useEffect(() => {
		const getContacts = async () => {
			try {
				const {
					data: { users, onlineUsers },
				} = await axios.get(GET_INITIAL_CONTACTS_ROUTE);
				dispatch({ type: reducerCases.SET_USER_CONTACTS, userContacts: users });
				dispatch({ type: reducerCases.SET_ONLINE_USERS, onlineUsers });
			} catch (err) {
				console.error(err);
				dispatch({ type: reducerCases.SET_CONTACTS_LOADED, value: true });
			}
		};
		if (userInfo?.id) getContacts();
	}, [userInfo?.id, dispatch]);

	const list = contactSearch ? filteredContacts : userContacts;

	return (
		<div className="min-h-0 flex-auto overflow-auto custom-scrollbar">
			{!contactsLoaded && <ChatListSkeleton />}

			{contactsLoaded && !userContacts.length && (
				<div className="flex flex-col items-center gap-3 px-8 py-16 text-center">
					<RiChatNewLine className="text-4xl text-accent" />
					<p className="font-medium text-primary-strong">No chats yet</p>
					<p className="text-sm text-secondary">
						Start a conversation with someone from your contacts.
					</p>
					<button
						className="mt-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-white hover:brightness-110"
						onClick={() => dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE })}
					>
						Start a new chat
					</button>
				</div>
			)}

			{contactsLoaded && contactSearch && !filteredContacts.length && (
				<p className="px-6 py-10 text-center text-sm text-secondary">
					No chats match “{contactSearch}”.
				</p>
			)}

			{contactsLoaded &&
				list.map((contact) => <ChatListItem data={contact} key={contact.id} />)}
		</div>
	);
}
