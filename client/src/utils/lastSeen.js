// "last seen today at 10:42", "last seen yesterday at 18:05", "last seen 8 Dec".
export function formatLastSeen(date) {
	if (!date) return 'offline';
	const d = new Date(date);
	const now = new Date();
	const yesterday = new Date();
	yesterday.setDate(now.getDate() - 1);
	const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	if (d.toDateString() === now.toDateString()) return `last seen today at ${time}`;
	if (d.toDateString() === yesterday.toDateString()) return `last seen yesterday at ${time}`;
	return `last seen ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
}
