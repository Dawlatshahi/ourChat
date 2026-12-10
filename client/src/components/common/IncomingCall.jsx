import { useStateProvider } from '@/context/StateContext';
import IncomingCallCard from './IncomingCallCard';

export default function IncomingCall() {
	const [{ incomingVoiceCall }] = useStateProvider();
	return <IncomingCallCard call={incomingVoiceCall} kind="voice" />;
}
