import React, { useEffect, useRef } from 'react';

export default function ContextMenu({
	options,
	coordinates,
	contextMenu,
	setContextMenu,
}) {
	const contextMenuRef = useRef(null);

	useEffect(() => {
		const handleOutsideClick = (event) => {
			if (event.target.id !== 'context-opener') {
				if (
					contextMenuRef.current &&
					!contextMenuRef.current.contains(event.target)
				) {
					setContextMenu(false);
				}
			}
		};

		document.addEventListener('click', handleOutsideClick);

		return () => {
			document.removeEventListener('click', handleOutsideClick);
		};
	}, []);

	useEffect(() => {
		const handleKeyPress = (e) => {
			if (e.key === 'Escape') {
				if (contextMenu) setContextMenu(false);
			}
		};
		window.addEventListener('keyup', handleKeyPress);
		return () => window.removeEventListener('keyup', handleKeyPress);
	}, []);

	const handleClick = (e, callBack) => {
		e.stopPropagation();
		callBack();
	};

	return (
		<div
			className="bg-dropdown-background fixed z-50 min-w-[160px] overflow-hidden rounded-xl border border-conversation-border py-1 shadow-xl"
			ref={contextMenuRef}
			style={{
				// Keep the menu inside the window.
				top: Math.max(8, Math.min(coordinates.y, window.innerHeight - 220)),
				left: Math.max(8, Math.min(coordinates.x, window.innerWidth - 180)),
			}}
		>
			<ul>
				{options.map(({ name, callBack }, index) => (
					<li
						key={index}
						className="cursor-pointer text-sm hover:bg-background-default-hover"
						onClick={(e) => handleClick(e, callBack)}
					>
						<span className="block px-4 py-2.5 text-primary-strong">{name}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
