import { useStateProvider } from '@/context/StateContext';
import { reducerCases } from '@/context/constants';
import { firebaseAuth } from '@/utils/FirebaseConfig';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/router';
import React, { useEffect } from 'react';

function logout() {
	const [{ socket, userInfo }, dispatch] = useStateProvider();
	const router = useRouter();
	useEffect(() => {
		socket?.current?.emit('signout');
		socket?.current?.disconnect();
		// Reset everything so the next login starts on the chat list.
		dispatch({ type: reducerCases.SET_EXIT_CHAT });
		dispatch({ type: reducerCases.SET_DEFAULT_PAGE });
		dispatch({ type: reducerCases.SET_NEW_USER, newUser: false });
		dispatch({ type: reducerCases.SET_USER_CONTACTS, userContacts: [] });
		dispatch({ type: reducerCases.SET_CONTACTS_LOADED, value: false });
		dispatch({
			type: reducerCases.SET_USER_INFO,
			userInfo: undefined,
		});
		signOut(firebaseAuth);
		router.push('/login');
	}, [socket]);
	return <div className="bg-conversation-panel-background"></div>;
}

export default logout;
