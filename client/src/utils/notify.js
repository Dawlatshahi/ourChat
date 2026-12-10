// Browser notifications and a short sound for new messages.
import { getSettings } from './settings';

export function requestNotificationPermission() {
	if (typeof window === 'undefined' || !('Notification' in window)) return;
	if (Notification.permission === 'default') {
		Notification.requestPermission().catch(() => {});
	}
}

// A short, soft two-tone "ping" made with the Web Audio API (no sound file needed).
export function playPing() {
	try {
		const ctx = new (window.AudioContext || window.webkitAudioContext)();
		[880, 1320].forEach((freq, i) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.frequency.value = freq;
			gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
			gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + i * 0.12 + 0.02);
			gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.2);
			osc.connect(gain).connect(ctx.destination);
			osc.start(ctx.currentTime + i * 0.12);
			osc.stop(ctx.currentTime + i * 0.12 + 0.22);
		});
		setTimeout(() => ctx.close(), 600);
	} catch {
		// Sound is optional.
	}
}

const preview = (message) => {
	if (message.type === 'image') return '📷 Photo';
	if (message.type === 'audio') return '🎤 Voice message';
	return message.message;
};

export function notifyNewMessage(message) {
	const { sounds, desktopNotifications } = getSettings();
	if (sounds) playPing();
	if (!desktopNotifications) return;
	if (typeof window === 'undefined' || !('Notification' in window)) return;
	if (Notification.permission !== 'granted' || !document.hidden) return;
	const name = message.sender?.name || 'New message';
	const n = new Notification(name, {
		body: preview(message),
		icon: message.sender?.profilePicture?.startsWith('http')
			? message.sender.profilePicture
			: '/favicon.png',
		tag: `ourchat-${message.senderId}`,
	});
	n.onclick = () => {
		window.focus();
		n.close();
	};
}
