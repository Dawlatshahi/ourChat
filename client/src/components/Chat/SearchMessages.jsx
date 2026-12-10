import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { calculateTime } from '@/utils/CalculateTime';
import React, { useMemo, useState } from 'react';
import { BiSearchAlt2 } from 'react-icons/bi';
import { IoClose } from 'react-icons/io5';

// Highlight the matching part of a message.
function Highlight({ text, term }) {
	const i = text.toLowerCase().indexOf(term.toLowerCase());
	if (i === -1) return text;
	return (
		<>
			{text.slice(0, i)}
			<mark className="rounded bg-accent/20 px-0.5 text-primary-strong">
				{text.slice(i, i + term.length)}
			</mark>
			{text.slice(i + term.length)}
		</>
	);
}

function SearchMessages() {
	const [{ currentChatUser, messages }, dispatch] = useStateProvider();
	const [searchTerm, setSearchTerm] = useState('');

	const results = useMemo(() => {
		const term = searchTerm.trim().toLowerCase();
		if (!term) return [];
		return messages.filter(
			(m) => m.type === 'text' && m.message.toLowerCase().includes(term)
		);
	}, [searchTerm, messages]);

	const jumpTo = (id) => {
		const el = document.getElementById(`msg-${id}`);
		if (!el) return;
		el.scrollIntoView({ behavior: 'smooth', block: 'center' });
		el.classList.add('ring-2', 'ring-accent');
		setTimeout(() => el.classList.remove('ring-2', 'ring-accent'), 1200);
	};

	return (
		<div className="flex h-full w-full flex-col border-l border-conversation-border bg-search-input-container-background">
			<div className="flex h-16 shrink-0 items-center gap-4 border-b border-conversation-border bg-panel-header-background px-4 text-primary-strong">
				<button
					onClick={() => dispatch({ type: reducerCases.SET_MESSAGES_SEARCH })}
					aria-label="Close search"
					className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-background-default-hover"
				>
					<IoClose className="text-xl" />
				</button>
				<span className="font-medium">Search messages</span>
			</div>

			<div className="shrink-0 px-3 py-2">
				<label className="flex h-10 items-center gap-3 rounded-full bg-input-background px-4 text-panel-header-icon focus-within:ring-2 focus-within:ring-accent/40">
					<BiSearchAlt2 className="shrink-0" />
					<input
						type="text"
						autoFocus
						placeholder={`Search in chat with ${currentChatUser.name}`}
						className="w-full bg-transparent text-sm text-primary-strong placeholder:text-secondary focus:outline-none"
						onChange={(e) => setSearchTerm(e.target.value)}
						value={searchTerm}
					/>
				</label>
			</div>

			<div className="min-h-0 flex-auto overflow-auto custom-scrollbar">
				{!searchTerm && (
					<p className="px-6 py-10 text-center text-sm text-secondary">
						Type to search your messages with {currentChatUser.name}.
					</p>
				)}
				{searchTerm && !results.length && (
					<p className="px-6 py-10 text-center text-sm text-secondary">No messages found.</p>
				)}
				{results.length > 0 && (
					<p className="px-5 pb-1 pt-2 text-xs text-secondary">
						{results.length} result{results.length === 1 ? '' : 's'}
					</p>
				)}
				{results.map((message) => (
					<button
						key={message.id}
						onClick={() => jumpTo(message.id)}
						className="flex w-full flex-col gap-1 border-b border-conversation-border px-5 py-3 text-left hover:bg-background-default-hover"
					>
						<span className="text-xs text-secondary">{calculateTime(message.createdAt)}</span>
						<span className="line-clamp-2 text-sm text-primary-strong">
							<Highlight text={message.message} term={searchTerm.trim()} />
						</span>
					</button>
				))}
			</div>
		</div>
	);
}

export default SearchMessages;
