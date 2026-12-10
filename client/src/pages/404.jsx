import Link from 'next/link';
import React from 'react';
import { IoLogoWechat } from 'react-icons/io5';

export default function NotFound() {
	return (
		<div className="relative bg-app flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
			<div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent/10">
				<IoLogoWechat className="h-12 w-12 text-accent" />
			</div>
			<p className="text-sm font-semibold uppercase tracking-widest text-accent">404</p>
			<h1 className="text-3xl font-semibold text-primary-strong">Page not found</h1>
			<p className="max-w-sm text-secondary">
				The page you’re looking for doesn’t exist or has moved.
			</p>
			<Link
				href="/"
				className="mt-2 rounded-xl bg-accent px-5 py-2.5 font-medium text-white shadow transition hover:bg-accent-strong"
			>
				Back to chats
			</Link>
		</div>
	);
}
