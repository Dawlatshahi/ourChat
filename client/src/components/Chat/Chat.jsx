import ChatContainer from '@/components/Chat/ChatContainer';
import ChatHeader from '@/components/Chat/ChatHeader';
import MessageBar from '@/components/Chat/MessageBar';
import { useSettings } from '@/utils/settings';
import React from 'react';

export default function Chat() {
	const { wallpaper } = useSettings();
	return (
		<div className="relative z-10 flex h-full w-full flex-col">
			{/* Doodle wallpaper (can be turned off in Settings > Chats) */}
			<div
				className={`pointer-events-none absolute inset-0 z-0 ${wallpaper ? 'chat-bg' : 'bg-app'}`}
			/>
			<ChatHeader />
			<ChatContainer />
			<MessageBar />
		</div>
	);
}
