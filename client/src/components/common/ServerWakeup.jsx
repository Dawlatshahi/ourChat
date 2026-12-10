import { HOST } from '@/utils/ApiRoutes';
import React, { useEffect, useState } from 'react';
import { IoLogoWechat } from 'react-icons/io5';

// The free server host sleeps after ~15 idle minutes and needs up to a minute
// to start again. While it does, show a friendly screen instead of errors.
export default function ServerWakeup({ children }) {
	const [status, setStatus] = useState('checking'); // checking | waking | ready
	const [seconds, setSeconds] = useState(0);

	useEffect(() => {
		let stopped = false;
		let retry;
		const started = Date.now();
		// Only show the waking screen if the server is slow to answer.
		const slow = setTimeout(() => !stopped && setStatus((s) => (s === 'ready' ? s : 'waking')), 1500);
		const tick = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 1000);

		const ping = async () => {
			try {
				const res = await fetch(`${HOST}/health`, { cache: 'no-store' });
				if (res.ok) {
					clearInterval(tick);
					clearTimeout(slow);
					if (!stopped) setStatus('ready');
					return;
				}
			} catch {
				// Not up yet.
			}
			if (!stopped) retry = setTimeout(ping, 3000);
		};
		ping();

		return () => {
			stopped = true;
			clearTimeout(slow);
			clearTimeout(retry);
			clearInterval(tick);
		};
	}, []);

	if (status === 'ready') return children;
	// The app waits for the server, so it never shows "server unreachable" errors on a cold start.
	if (status === 'checking') return <div className="h-[100dvh] bg-app" />;

	return (
		<>
			<div
				role="status"
				className="fixed inset-0 z-[100] flex items-center justify-center bg-app px-6"
			>
				<div className="w-full max-w-sm rounded-3xl border border-conversation-border bg-surface p-8 text-center shadow-xl">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
						<IoLogoWechat className="h-10 w-10 animate-pulse text-accent" />
					</div>
					<h2 className="mt-5 text-lg font-semibold text-primary-strong">
						Waking up the server…
					</h2>
					<p className="mt-2 text-sm text-secondary">
						ourChat runs on a free host that sleeps when nobody is using it. It
						usually takes under a minute to start.
					</p>
					<div className="mt-6 h-1.5 overflow-hidden rounded-full bg-input-background">
						<div
							className="h-full rounded-full bg-accent transition-all duration-1000"
							style={{ width: `${Math.min(95, (seconds / 60) * 100)}%` }}
						/>
					</div>
					<p className="mt-2 text-xs text-secondary">{seconds}s</p>
				</div>
			</div>
		</>
	);
}
