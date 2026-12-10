import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { formatCallDuration, getIceServers } from '@/utils/webrtc';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
	MdCallEnd,
	MdMic,
	MdMicOff,
	MdVideocam,
	MdVideocamOff,
} from 'react-icons/md';

// How long the caller waits for an answer before giving up.
const RING_TIMEOUT_MS = 45_000;
// How long a dropped connection may try to recover before the call ends.
const RECONNECT_GRACE_MS = 10_000;

const fallbackAvatar = (e) => {
	if (!e.currentTarget.src.endsWith('/default_avatar.png')) {
		e.currentTarget.src = '/default_avatar.png';
	}
};

// One call between two people, using WebRTC. The server only passes the
// setup messages (offer, answer, ICE candidates) over Socket.IO; audio and
// video go straight from browser to browser.
//
// Flow: the caller rings the other person. When they accept, the caller
// sends an offer, the callee replies with an answer, both sides trade ICE
// candidates, and the media starts flowing.
export default function Container({ data }) {
	const [{ socket }, dispatch] = useStateProvider();
	const isVideo = data.callType === 'video';
	const isCaller = data.type === 'out-going';
	const peerId = data.id;

	const [status, setStatus] = useState(isCaller ? 'ringing' : 'connecting');
	const [duration, setDuration] = useState(0);
	const [micOn, setMicOn] = useState(true);
	const [cameraOn, setCameraOn] = useState(isVideo);

	const localVideoRef = useRef(null);
	const remoteVideoRef = useRef(null);
	const remoteAudioRef = useRef(null);
	const pcRef = useRef(null);
	const localStreamRef = useRef(null);
	const endedRef = useRef(false);

	useEffect(() => {
		const s = socket.current;
		const pendingSignals = [];
		const pendingCandidates = [];
		let ringTimer;
		let reconnectTimer;
		let durationTimer;
		let cancelled = false;
		let accepted = false;
		let markMediaReady;
		const mediaReady = new Promise((resolve) => {
			markMediaReady = resolve;
		});

		const sendSignal = (signal) => s.emit('webrtc-signal', { to: peerId, signal });

		const cleanUp = () => {
			clearTimeout(ringTimer);
			clearTimeout(reconnectTimer);
			clearInterval(durationTimer);
			pcRef.current?.close();
			pcRef.current = null;
			localStreamRef.current?.getTracks().forEach((track) => track.stop());
			localStreamRef.current = null;
		};

		const finish = ({ notifyPeer = true, message } = {}) => {
			if (endedRef.current) return;
			endedRef.current = true;
			if (notifyPeer) s.emit('end-call', { to: peerId });
			if (message) toast.info(message);
			cleanUp();
			dispatch({ type: reducerCases.END_CALL });
		};

		const startTimer = () => {
			if (durationTimer) return;
			const startedAt = Date.now();
			durationTimer = setInterval(
				() => setDuration(Math.floor((Date.now() - startedAt) / 1000)),
				1000
			);
		};

		const createPeerConnection = () => {
			const pc = new RTCPeerConnection({ iceServers: getIceServers() });
			pcRef.current = pc;

			localStreamRef.current
				?.getTracks()
				.forEach((track) => pc.addTrack(track, localStreamRef.current));

			pc.onicecandidate = ({ candidate }) => {
				if (candidate) sendSignal({ type: 'candidate', candidate });
			};

			pc.ontrack = ({ streams: [stream] }) => {
				if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
				if (remoteAudioRef.current) remoteAudioRef.current.srcObject = stream;
			};

			pc.onconnectionstatechange = () => {
				const state = pc.connectionState;
				if (state === 'connected') {
					clearTimeout(reconnectTimer);
					setStatus('connected');
					startTimer();
				} else if (state === 'disconnected') {
					setStatus('reconnecting');
					reconnectTimer = setTimeout(
						() => finish({ message: 'The call was disconnected.' }),
						RECONNECT_GRACE_MS
					);
				} else if (state === 'failed') {
					finish({ message: 'The call could not connect.' });
				}
			};
			return pc;
		};

		const flushCandidates = async () => {
			const pc = pcRef.current;
			while (pc && pendingCandidates.length) {
				try {
					await pc.addIceCandidate(pendingCandidates.shift());
				} catch (err) {
					console.warn('Could not add ICE candidate', err);
				}
			}
		};

		const handleSignal = async (signal) => {
			const pc = pcRef.current;
			if (!pc) {
				pendingSignals.push(signal);
				return;
			}
			try {
				if (signal.type === 'offer') {
					await pc.setRemoteDescription(signal.description);
					const answer = await pc.createAnswer();
					await pc.setLocalDescription(answer);
					sendSignal({ type: 'answer', description: pc.localDescription });
					await flushCandidates();
				} else if (signal.type === 'answer') {
					await pc.setRemoteDescription(signal.description);
					await flushCandidates();
				} else if (signal.type === 'candidate') {
					if (pc.remoteDescription) await pc.addIceCandidate(signal.candidate);
					else pendingCandidates.push(signal.candidate);
				}
			} catch (err) {
				console.error('Call setup failed', err);
				finish({ message: 'The call could not connect.' });
			}
		};

		// Listeners first, so no early message from the other side is lost.
		const onSignal = ({ from, signal }) => {
			if (from === peerId) handleSignal(signal);
		};
		const onEnded = ({ from }) => {
			if (from === peerId) finish({ notifyPeer: false, message: 'Call ended.' });
		};
		const onAccepted = async () => {
			accepted = true;
			clearTimeout(ringTimer);
			setStatus('connecting');
			// The other person may answer before our microphone/camera is ready.
			if (!(await mediaReady) || cancelled || endedRef.current) return;
			try {
				const pc = createPeerConnection();
				const offer = await pc.createOffer();
				await pc.setLocalDescription(offer);
				sendSignal({ type: 'offer', description: pc.localDescription });
			} catch (err) {
				console.error('Call setup failed', err);
				finish({ message: 'The call could not connect.' });
			}
		};
		s.on('webrtc-signal', onSignal);
		s.on('call-ended', onEnded);
		if (isCaller) s.on('accept-call', onAccepted);

		const start = async () => {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({
					audio: true,
					video: isVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
				});
				if (cancelled) {
					stream.getTracks().forEach((track) => track.stop());
					markMediaReady(false);
					return;
				}
				localStreamRef.current = stream;
				if (localVideoRef.current) localVideoRef.current.srcObject = stream;
				markMediaReady(true);
			} catch (err) {
				console.error(err);
				markMediaReady(false);
				finish({
					message: isVideo
						? 'Allow camera and microphone access to make video calls.'
						: 'Allow microphone access to make calls.',
				});
				return;
			}

			if (isCaller) {
				if (accepted) return;
				ringTimer = setTimeout(
					() => finish({ message: 'No answer.' }),
					RING_TIMEOUT_MS
				);
			} else {
				// Ready for the caller's offer: only now tell them we accepted,
				// so their offer cannot arrive before we are listening.
				createPeerConnection();
				while (pendingSignals.length) await handleSignal(pendingSignals.shift());
				s.emit('accept-incoming-call', { id: peerId });
			}
		};
		start();

		return () => {
			cancelled = true;
			s.off('webrtc-signal', onSignal);
			s.off('call-ended', onEnded);
			s.off('accept-call', onAccepted);
			cleanUp();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const hangUp = () => {
		if (endedRef.current) return;
		endedRef.current = true;
		socket.current.emit('end-call', { to: peerId });
		pcRef.current?.close();
		localStreamRef.current?.getTracks().forEach((track) => track.stop());
		dispatch({ type: reducerCases.END_CALL });
	};

	const toggleMic = () => {
		const track = localStreamRef.current?.getAudioTracks()[0];
		if (!track) return;
		track.enabled = !track.enabled;
		setMicOn(track.enabled);
	};

	const toggleCamera = () => {
		const track = localStreamRef.current?.getVideoTracks()[0];
		if (!track) return;
		track.enabled = !track.enabled;
		setCameraOn(track.enabled);
	};

	const statusText = {
		ringing: 'Ringing…',
		connecting: 'Connecting…',
		reconnecting: 'Reconnecting…',
		connected: formatCallDuration(duration),
	}[status];

	const showVideo = isVideo && status === 'connected';
	const controlButton =
		'flex h-14 w-14 items-center justify-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70';

	return (
		<div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-slate-950 text-white">
			{/* Remote video fills the screen once the call is connected. */}
			{isVideo && (
				<video
					ref={remoteVideoRef}
					autoPlay
					playsInline
					className={`absolute inset-0 h-full w-full object-cover ${showVideo ? '' : 'invisible'}`}
				/>
			)}
			{!isVideo && <audio ref={remoteAudioRef} autoPlay />}

			<div
				className={`relative z-10 flex flex-col items-center gap-2 pt-16 text-center ${showVideo ? 'drop-shadow-lg' : ''}`}
			>
				{!showVideo && (
					<img
						src={data.profilePicture || '/default_avatar.png'}
						onError={fallbackAvatar}
						alt=""
						className={`mb-6 h-36 w-36 rounded-full object-cover ring-4 ring-white/10 sm:h-44 sm:w-44 ${status === 'ringing' ? 'animate-pulse' : ''}`}
					/>
				)}
				<h2 className="text-2xl font-semibold sm:text-3xl">{data.name}</h2>
				<p className="text-sm text-white/70" aria-live="polite">
					{isVideo ? 'Video call' : 'Voice call'} · {statusText}
				</p>
			</div>

			{/* Your own camera, small in the corner. */}
			{isVideo && (
				<video
					ref={localVideoRef}
					autoPlay
					playsInline
					muted
					className={`absolute right-4 top-4 z-10 h-36 w-24 rounded-xl bg-slate-800 object-cover shadow-xl ring-1 ring-white/20 sm:h-44 sm:w-32 ${cameraOn ? '' : 'opacity-0'}`}
					style={{ transform: 'scaleX(-1)' }}
				/>
			)}

			<div className="relative z-10 mb-12 flex items-center gap-5 rounded-full bg-black/30 px-6 py-3 backdrop-blur">
				<button
					type="button"
					onClick={toggleMic}
					className={`${controlButton} ${micOn ? 'bg-white/15 hover:bg-white/25' : 'bg-white text-slate-900'}`}
					aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
					title={micOn ? 'Mute' : 'Unmute'}
				>
					{micOn ? <MdMic size={26} /> : <MdMicOff size={26} />}
				</button>
				{isVideo && (
					<button
						type="button"
						onClick={toggleCamera}
						className={`${controlButton} ${cameraOn ? 'bg-white/15 hover:bg-white/25' : 'bg-white text-slate-900'}`}
						aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
						title={cameraOn ? 'Camera off' : 'Camera on'}
					>
						{cameraOn ? <MdVideocam size={26} /> : <MdVideocamOff size={26} />}
					</button>
				)}
				<button
					type="button"
					onClick={hangUp}
					className={`${controlButton} bg-red-600 hover:bg-red-500`}
					aria-label="End call"
					title="End call"
				>
					<MdCallEnd size={28} />
				</button>
			</div>
		</div>
	);
}
