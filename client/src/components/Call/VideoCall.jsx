import { useStateProvider } from '@/context/StateContext';
import dynamic from 'next/dynamic';
import { useEffect } from 'react';

const Container = dynamic(() => import('@/components/Call/Container'), {
	ssr: false,
});

export default function VideoCall() {
	const [{ videoCall, socket, userInfo }] = useStateProvider();

	// Ring the other person when we start the call.
	useEffect(() => {
		if (videoCall.type === 'out-going') {
			socket.current.emit('outgoing-video-call', {
				to: videoCall.id,
				from: {
					id: userInfo.id,
					profilePicture: userInfo.profileImage,
					name: userInfo.name,
				},
				callType: videoCall.callType,
				roomId: videoCall.roomId,
			});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return <Container data={videoCall} />;
}
