import { useEffect, useState } from 'react';

// User preferences, saved in this browser (localStorage).
const DEFAULTS = {
	theme: 'system', // 'system' | 'light' | 'dark'
	wallpaper: true, // doodle pattern behind messages
	enterToSend: true, // Enter sends; otherwise Ctrl/Cmd + Enter sends
	sounds: true, // ping on new messages
	desktopNotifications: true, // pop-up when the tab is in the background
};

const KEY = 'ourchat-settings';
const EVENT = 'ourchat-settings-change';

export function getSettings() {
	if (typeof window === 'undefined') return DEFAULTS;
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
		// Older versions saved only the theme under "theme".
		const theme = localStorage.getItem('theme') || saved.theme || DEFAULTS.theme;
		return { ...DEFAULTS, ...saved, theme };
	} catch {
		return DEFAULTS;
	}
}

export function setSetting(name, value) {
	const next = { ...getSettings(), [name]: value };
	localStorage.setItem(KEY, JSON.stringify(next));
	if (name === 'theme') applyTheme(value);
	window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
}

// Dark theme = <html class="dark">. "system" follows the operating system.
export function applyTheme(mode) {
	if (mode === 'system') localStorage.removeItem('theme');
	else localStorage.setItem('theme', mode);
	const dark =
		mode === 'dark' ||
		(mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
	document.documentElement.classList.toggle('dark', dark);
}

// React hook: current settings, re-rendered whenever one changes.
export function useSettings() {
	const [settings, setSettings] = useState(DEFAULTS);
	useEffect(() => {
		setSettings(getSettings());
		const onChange = (e) => setSettings(e.detail);
		window.addEventListener(EVENT, onChange);
		return () => window.removeEventListener(EVENT, onChange);
	}, []);
	return settings;
}
