// Settings for WebRTC calls. Google's public STUN servers let two browsers
// find each other for free. A TURN relay is optional and only needed when a
// direct connection is blocked (some office or mobile networks).
export function getIceServers() {
	const servers = [
		{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
	];
	const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
	if (turnUrl) {
		servers.push({
			urls: turnUrl.split(',').map((url) => url.trim()),
			username: process.env.NEXT_PUBLIC_TURN_USERNAME,
			credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
		});
	}
	return servers;
}

export function formatCallDuration(totalSeconds) {
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = String(totalSeconds % 60).padStart(2, '0');
	return `${minutes}:${seconds}`;
}
