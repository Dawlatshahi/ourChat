// Small helper so HTTP controllers can push live updates over Socket.io.
// index.js sets global.io and keeps global.onlineUsers (userId -> socketId).

export function notifyUser(userId, event, payload) {
	const socketId = global.onlineUsers?.get(userId);
	if (socketId && global.io) {
		global.io.to(socketId).emit(event, payload);
	}
}
