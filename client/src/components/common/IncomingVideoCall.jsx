import { useStateProvider } from '@/context/StateContext';
import IncomingCallCard from './IncomingCallCard';

export default function IncomingVideoCall() {
	const [{ incomingVideoCall }] = useStateProvider();
	return <IncomingCallCard call={incomingVideoCall} kind="video" />;
}
