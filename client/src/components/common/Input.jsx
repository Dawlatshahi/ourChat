import React from 'react';

export default function Input({ name, state, setState, label = false }) {
	return (
		<label className="flex flex-col gap-1.5">
			{label && <span className="text-sm font-medium text-accent">{name}</span>}
			<input
				name={name}
				type="text"
				value={state}
				onChange={(e) => setState(e.target.value)}
				className="h-11 w-full rounded-xl border border-conversation-border bg-input-background px-4 text-sm text-primary-strong focus:outline-none focus:ring-2 focus:ring-accent/40"
			/>
		</label>
	);
}
