import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { GET_ALL_CONTACTS } from '@/utils/ApiRoutes';
import axios from 'axios';
import { toast } from 'react-toastify';
import React, { useEffect, useMemo, useState } from 'react';
import { BiArrowBack, BiSearchAlt2 } from 'react-icons/bi';
import { ChatListSkeleton } from '../common/Skeleton';
import ChatListItem from './ChatListItem';

// "New chat" page: everyone on ourChat, grouped by first letter.
function ContactsList() {
	const [{ userInfo }, dispatch] = useStateProvider();
	const [allContacts, setAllContacts] = useState(null);
	const [searchTerm, setSearchTerm] = useState('');

	useEffect(() => {
		axios
			.get(GET_ALL_CONTACTS)
			.then(({ data: { users } }) => setAllContacts(users))
			.catch((err) => {
				console.error(err);
				toast.error('Could not load people. Check that the server is running.');
				setAllContacts({});
			});
	}, []);

	const groups = useMemo(() => {
		if (!allContacts) return [];
		const term = searchTerm.trim().toLowerCase();
		return Object.entries(allContacts)
			.map(([letter, users]) => [
				letter,
				users.filter(
					(u) =>
						u.id !== userInfo?.id &&
						(!term || u.name.toLowerCase().includes(term))
				),
			])
			.filter(([, users]) => users.length);
	}, [allContacts, searchTerm, userInfo?.id]);

	const close = () => dispatch({ type: reducerCases.SET_ALL_CONTACTS_PAGE });

	return (
		<div className="flex h-full flex-col">
			<div className="flex h-16 shrink-0 items-center gap-4 border-b border-conversation-border bg-panel-header-background px-4 text-primary-strong">
				<button
					onClick={close}
					aria-label="Back"
					className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-background-default-hover"
				>
					<BiArrowBack className="text-xl" />
				</button>
				<span className="text-lg font-medium">New chat</span>
			</div>

			<div className="shrink-0 px-3 py-2">
				<label className="flex h-10 items-center gap-3 rounded-full bg-input-background px-4 text-panel-header-icon focus-within:ring-2 focus-within:ring-accent/40">
					<BiSearchAlt2 className="shrink-0" />
					<input
						type="text"
						autoFocus
						placeholder="Search people"
						className="w-full bg-transparent text-sm text-primary-strong placeholder:text-secondary focus:outline-none"
						onChange={(e) => setSearchTerm(e.target.value)}
						value={searchTerm}
					/>
				</label>
			</div>

			<div className="min-h-0 flex-auto overflow-auto custom-scrollbar">
				{!allContacts && <ChatListSkeleton />}
				{allContacts && !groups.length && (
					<p className="px-6 py-10 text-center text-sm text-secondary">
						{searchTerm
							? `Nobody matches “${searchTerm}”.`
							: 'Nobody else has joined yet. Invite a friend to try ourChat!'}
					</p>
				)}
				{groups.map(([letter, users]) => (
					<div key={letter}>
						<div className="px-5 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-accent">
							{letter}
						</div>
						{users.map((contact) => (
							<ChatListItem data={contact} isContactPage key={contact.id} />
						))}
					</div>
				))}
			</div>
		</div>
	);
}

export default ContactsList;
