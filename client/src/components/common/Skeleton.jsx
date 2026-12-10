import React from 'react';

// Grey placeholder shapes shown while data loads.
export function SkeletonBlock({ className = '' }) {
	return (
		<div
			className={`relative overflow-hidden rounded bg-background-default-hover ${className}`}
		>
			<div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
		</div>
	);
}

export function ChatListSkeleton({ rows = 7 }) {
	return (
		<div className="flex flex-col">
			{Array.from({ length: rows }).map((_, i) => (
				<div key={i} className="flex items-center gap-3 px-4 py-3">
					<SkeletonBlock className="h-12 w-12 shrink-0 rounded-full" />
					<div className="flex w-full flex-col gap-2">
						<SkeletonBlock className="h-3 w-1/2" />
						<SkeletonBlock className="h-3 w-3/4" />
					</div>
				</div>
			))}
		</div>
	);
}

export function MessagesSkeleton() {
	const widths = ['w-1/3', 'w-1/2', 'w-2/5', 'w-1/4', 'w-1/2', 'w-1/3'];
	return (
		<div className="flex flex-col gap-3 px-4 py-6 sm:px-10">
			{widths.map((w, i) => (
				<div key={i} className={`flex ${i % 2 ? 'justify-end' : 'justify-start'}`}>
					<SkeletonBlock className={`h-10 rounded-2xl ${w}`} />
				</div>
			))}
		</div>
	);
}
