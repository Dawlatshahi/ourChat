import { StateProvider } from '@/context/StateContext';
import reducer, { initialState } from '@/context/StateReducers';
import '@/styles/globals.css';
import '@/utils/setupAxios';
import ServerWakeup from '@/components/common/ServerWakeup';
import Head from 'next/head';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function App({ Component, pageProps }) {
	return (
		<StateProvider initialState={initialState} reducer={reducer}>
			<Head>
				<title>ourChat</title>
				<link rel="shortcut icon" href="/favicon.png" />
			</Head>
			<ServerWakeup>
				<Component {...pageProps} />
			</ServerWakeup>
			<ToastContainer autoClose={2000} />{' '}
		</StateProvider>
	);
}
