import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import React from 'react';
import ChatListHeader from './ChatListHeader';
import ContactsList from './ContactsList';
import EditProfile from './EditProfile';
import List from './List';
import SearchBar from './SearchBar';
import Settings from '../Settings/Settings';

// Left column: chats, "new chat" contacts page, settings, or the profile panel.
export default function ChatList() {
	const [{ contactsPage, editProfilePage, settingsPage, userInfo }, dispatch] =
		useStateProvider();

	let content;
	if (contactsPage) {
		content = <ContactsList />;
	} else if (settingsPage) {
		content = <Settings />;
	} else if (editProfilePage) {
		content = (
			<EditProfile
				userInfo={userInfo}
				onClose={() => dispatch({ type: reducerCases.SET_DEFAULT_PAGE })}
			/>
		);
	} else {
		content = (
			<>
				<ChatListHeader />
				<SearchBar />
				<List />
			</>
		);
	}

	return (
		<div className="flex h-full flex-col border-r border-conversation-border bg-search-input-container-background">
			{content}
		</div>
	);
}
