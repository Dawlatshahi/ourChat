// Load .env before any other module reads process.env.
import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import { Server } from 'socket.io';
import {
	findUserIdByEmail,
	verifyIdToken,
} from './middlewares/AuthMiddleware.js';
import AuthRoutes from './routes/AuthRoutes.js';
import MessageRoutes from './routes/MessageRoutes.js';
import getPrismaInstance from './utils/PrismaClient.js';

const app = express();

// Only the client's own domain(s) may call the API, e.g.
// CLIENT_URL=https://ourchat.vercel.app,http://localhost:3000
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
	.split(',')
	.map((origin) => origin.trim())
	.filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
// Onboarding sends the profile picture as base64, so allow a little more than the default.
app.use(express.json({ limit: '2mb' }));

app.use('/uploads/recordings', express.static('uploads/recordings'));
app.use('/uploads/images/', express.static('uploads/images'));

// Simple health check for hosting platforms and uptime pings.
app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth/', AuthRoutes);
app.use('/api/messages', MessageRoutes);

// Central error handler: log the details, send a generic message.
app.use((err, req, res, next) => {
	if (err instanceof multer.MulterError) {
		return res.status(400).json({ msg: err.message, status: false });
	}
	if (err.status && err.status < 500) {
		return res.status(err.status).json({ msg: err.message, status: false });
	}
	console.error(err);
	return res.status(500).json({ msg: 'Something went wrong', status: false });
});

const PORT = process.env.PORT || 3005;
const server = app.listen(PORT, () => {
	console.log(`server started on port ${PORT}`);
});

const io = new Server(server, {
	cors: { origin: allowedOrigins },
});

// Every socket must present a valid Firebase ID token. The user id used for
// all events comes from that token, never from the client's payload.
io.use(async (socket, next) => {
	try {
		const token = socket.handshake.auth?.token;
		if (!token) return next(new Error('unauthorized'));
		const { email } = await verifyIdToken(token);
		const userId = await findUserIdByEmail(email);
		if (!userId) return next(new Error('unauthorized'));
		socket.userId = userId;
		next();
	} catch {
		next(new Error('unauthorized'));
	}
});

global.onlineUsers = new Map();
global.io = io;

// Save "last seen" and tell everyone, so chat headers can show it.
async function markLastSeen(socket, userId) {
	const lastSeen = new Date();
	try {
		await getPrismaInstance().user.update({
			where: { id: userId },
			data: { lastSeen },
		});
	} catch (err) {
		console.warn('Could not save last seen:', err.message);
	}
	socket.broadcast.emit('user-last-seen', { userId, lastSeen });
}

const broadcastOnlineUsers = (socket) => {
	socket.broadcast.emit('online-users', {
		onlineUsers: Array.from(onlineUsers.keys()),
	});
};

io.on('connection', (socket) => {
	const userId = socket.userId;
	onlineUsers.set(userId, socket.id);
	broadcastOnlineUsers(socket);

	// Kept for older clients; the user is already registered on connect.
	socket.on('add-user', () => {
		onlineUsers.set(userId, socket.id);
		broadcastOnlineUsers(socket);
	});

	socket.on('signout', () => {
		onlineUsers.delete(userId);
		broadcastOnlineUsers(socket);
		markLastSeen(socket, userId);
	});

	socket.on('disconnect', () => {
		// Only remove the user if this socket is still their active one.
		if (onlineUsers.get(userId) === socket.id) {
			onlineUsers.delete(userId);
			broadcastOnlineUsers(socket);
			markLastSeen(socket, userId);
		}
	});

	const relayOutgoingCall = (incomingEvent, offlineEvent) => (data) => {
		const sendUserSocket = onlineUsers.get(data.to);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit(incomingEvent, {
				from: { ...data.from, id: userId },
				roomId: data.roomId,
				callType: data.callType,
			});
		} else {
			socket.emit(offlineEvent);
		}
	};

	socket.on(
		'outgoing-voice-call',
		relayOutgoingCall('incoming-voice-call', 'voice-call-offline')
	);
	socket.on(
		'outgoing-video-call',
		relayOutgoingCall('incoming-video-call', 'video-call-offline')
	);

	socket.on('reject-voice-call', (data) => {
		const sendUserSocket = onlineUsers.get(data.from);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit('voice-call-rejected');
		}
	});

	socket.on('reject-video-call', (data) => {
		const sendUserSocket = onlineUsers.get(data.from);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit('video-call-rejected');
		}
	});

	socket.on('accept-incoming-call', ({ id }) => {
		const sendUserSocket = onlineUsers.get(id);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit('accept-call');
		}
	});

	// WebRTC signalling: offers, answers and ICE candidates are passed
	// between the two people in a call. Audio and video then flow directly
	// between their browsers, never through this server.
	socket.on('webrtc-signal', ({ to, signal } = {}) => {
		if (!signal || typeof signal !== 'object') return;
		const sendUserSocket = onlineUsers.get(to);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit('webrtc-signal', { from: userId, signal });
		}
	});

	// Either person hung up (or the caller cancelled before an answer).
	socket.on('end-call', ({ to } = {}) => {
		const sendUserSocket = onlineUsers.get(to);
		if (sendUserSocket) {
			socket.to(sendUserSocket).emit('call-ended', { from: userId });
		}
	});

	socket.on('send-msg', (data) => {
		// Only relay messages that this user actually sent.
		if (!data?.message || data.message.senderId !== userId) return;
		const sendUserSocket = onlineUsers.get(data.to);
		if (sendUserSocket) {
			socket
				.to(sendUserSocket)
				.emit('msg-recieve', { from: userId, message: data.message });
		}
	});

	// "typing…" indicator: relay to the other person only.
	socket.on('typing', ({ to, isTyping } = {}) => {
		const sendUserSocket = onlineUsers.get(to);
		if (sendUserSocket) {
			socket
				.to(sendUserSocket)
				.emit('typing', { from: userId, isTyping: Boolean(isTyping) });
		}
	});

	socket.on('mark-read', ({ id }) => {
		const sendUserSocket = onlineUsers.get(id);
		if (sendUserSocket) {
			socket
				.to(sendUserSocket)
				.emit('mark-read-recieve', { id, recieverId: userId });
		}
	});
});
