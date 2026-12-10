import { useStateProvider } from '@/context/StateContext';
import dynamic from 'next/dynamic';
import { useEffect } from 'react';

const Container = dynamic(() => import('@/components/Call/Container'), {
	ssr: false,
});

export default function VoiceCall() {
	const [{ voiceCall, socket, userInfo }] = useStateProvider();

	// Ring the other person when we start the call.
	useEffect(() => {
		if (voiceCall.type === 'out-going') {
			socket.current.emit('outgoing-voice-call', {
				to: voiceCall.id,
				from: {
					id: userInfo.id,
					profilePicture: userInfo.profileImage,
					name: userInfo.name,
				},
				callType: voiceCall.callType,
				roomId: voiceCall.roomId,
			});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return <Container data={voiceCall} />;
}
