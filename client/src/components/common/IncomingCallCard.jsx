import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { useEffect } from 'react';
import { MdCall, MdCallEnd, MdVideocam } from 'react-icons/md';

const fallbackAvatar = (e) => {
	if (!e.currentTarget.src.endsWith('/default_avatar.png')) {
		e.currentTarget.src = '/default_avatar.png';
	}
};

// The ringing pop-up for an incoming voice or video call.
export default function IncomingCallCard({ call, kind }) {
	const [{ socket }, dispatch] = useStateProvider();
	const isVideo = kind === 'video';

	// Play the ringtone while the pop-up is open.
	useEffect(() => {
		const audio = new Audio('/call-sound.mp3');
		audio.loop = true;
		audio.play().catch(() => {
			// Browsers block sound until the page has been clicked once.
		});
		return () => {
			audio.pause();
			audio.currentTime = 0;
		};
	}, []);

	const clearIncoming = () =>
		dispatch(
			isVideo
				? { type: reducerCases.SET_INCOMING_VIDEO_CALL, incomingVideoCall: undefined }
				: { type: reducerCases.SET_INCOMING_VOICE_CALL, incomingVoiceCall: undefined }
		);

	const accept = () => {
		clearIncoming();
		const active = { ...call, type: 'in-coming' };
		dispatch(
			isVideo
				? { type: reducerCases.SET_VIDEO_CALL, videoCall: active }
				: { type: reducerCases.SET_VOICE_CALL, voiceCall: active }
		);
		// The call screen tells the caller we accepted once it is ready to connect.
	};

	const decline = () => {
		clearIncoming();
		socket.current.emit(isVideo ? 'reject-video-call' : 'reject-voice-call', {
			from: call.id,
		});
	};

	return (
		<div
			role="alertdialog"
			aria-label={`Incoming ${isVideo ? 'video' : 'voice'} call from ${call.name}`}
			className="fixed bottom-6 right-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] items-center gap-4 rounded-2xl border border-conversation-border bg-conversation-panel-background p-4 text-primary-strong shadow-2xl sm:right-6"
		>
			<img
				src={call.profilePicture || '/default_avatar.png'}
				onError={fallbackAvatar}
				alt=""
				className="h-14 w-14 shrink-0 animate-pulse rounded-full object-cover"
			/>
			<div className="min-w-0 flex-1">
				<p className="truncate font-semibold">{call.name}</p>
				<p className="flex items-center gap-1 text-xs text-secondary">
					{isVideo ? <MdVideocam /> : <MdCall />}
					Incoming {isVideo ? 'video' : 'voice'} call
				</p>
			</div>
			<button
				type="button"
				onClick={decline}
				className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-500"
				aria-label="Decline"
				title="Decline"
			>
				<MdCallEnd size={22} />
			</button>
			<button
				type="button"
				onClick={accept}
				className="flex h-11 w-11 items-center justify-center rounded-full bg-green-600 text-white transition hover:bg-green-500"
				aria-label="Accept"
				title="Accept"
			>
				{isVideo ? <MdVideocam size={22} /> : <MdCall size={22} />}
			</button>
		</div>
	);
}
