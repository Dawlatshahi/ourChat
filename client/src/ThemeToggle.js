import { setSetting, useSettings } from '@/utils/settings';
import { useEffect, useState } from 'react';
import { BsMoonStarsFill, BsSunFill } from 'react-icons/bs';

// One-click light/dark switch. The full choice (incl. "system") is in Settings > Chats.
export default function ThemeToggle({ className = '' }) {
	const { theme } = useSettings();
	const [dark, setDark] = useState(false);

	useEffect(() => {
		setDark(document.documentElement.classList.contains('dark'));
	}, [theme]);

	const toggle = () => {
		setSetting('theme', dark ? 'light' : 'dark');
		setDark(!dark);
	};

	return (
		<button
			onClick={toggle}
			title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
			aria-label="Toggle theme"
			className={
				className ||
				'flex h-9 w-9 items-center justify-center rounded-full text-panel-header-icon hover:bg-background-default-hover transition'
			}
		>
			{dark ? <BsSunFill size={16} /> : <BsMoonStarsFill size={16} />}
		</button>
	);
}
