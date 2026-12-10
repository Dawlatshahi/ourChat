import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { BiSearchAlt2 } from 'react-icons/bi';
import { IoClose } from 'react-icons/io5';

export default function SearchBar() {
	const [{ contactSearch }, dispatch] = useStateProvider();
	const setSearch = (value) =>
		dispatch({ type: reducerCases.SET_CONTACT_SEARCH, contactSearch: value });

	return (
		<div className="shrink-0 px-3 py-2">
			<label className="flex h-10 items-center gap-3 rounded-full bg-input-background px-4 text-panel-header-icon focus-within:ring-2 focus-within:ring-accent/40">
				<BiSearchAlt2 className="shrink-0" />
				<input
					id="chat-search"
					type="text"
					placeholder="Search chats"
					className="w-full bg-transparent text-sm text-primary-strong placeholder:text-secondary focus:outline-none"
					value={contactSearch}
					onChange={(e) => setSearch(e.target.value)}
				/>
				{contactSearch && (
					<button onClick={() => setSearch('')} aria-label="Clear search">
						<IoClose />
					</button>
				)}
			</label>
		</div>
	);
}
