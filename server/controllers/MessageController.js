import getPrismaInstance from '../utils/PrismaClient.js';
import { notifyUser } from '../utils/realtime.js';
import { saveUpload } from '../utils/storage.js';

const MAX_TEXT_LENGTH = 5000;

// All handlers act as the logged-in user (req.userId, set by requireUser).

// Small preview of the message being replied to.
const replyToSelect = {
	select: { id: true, message: true, type: true, senderId: true },
};

const ALLOWED_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const otherParticipant = (message, userId) =>
	message.senderId === userId ? message.recieverId : message.senderId;

const isParticipant = (message, userId) =>
	message.senderId === userId || message.recieverId === userId;

const parseId = (value) => {
	const id = parseInt(value, 10);
	return Number.isInteger(id) && id > 0 ? id : null;
};

export const deleteMessage = async (req, res, next) => {
	try {
		const messageId = parseId(req.params.id);
		if (!messageId) return res.status(400).send('Invalid message id.');

		const prisma = getPrismaInstance();
		const message = await prisma.messages.findUnique({
			where: { id: messageId },
			select: { senderId: true, recieverId: true },
		});
		if (!message) return res.status(404).send('Message not found.');
		if (message.senderId !== req.userId) {
			return res.status(403).send('You can only delete your own messages.');
		}

		await prisma.messages.delete({ where: { id: messageId } });
		// Remove it from the other person's screen right away.
		notifyUser(message.recieverId, 'message-deleted', {
			id: messageId,
			from: req.userId,
		});
		res.status(204).end();
	} catch (error) {
		next(error);
	}
};

export const getMessages = async (req, res, next) => {
	try {
		const prisma = getPrismaInstance();
		const from = req.userId;
		const to = parseId(req.params.to);
		if (!to) return res.status(400).send('Invalid user id.');

		const messages = await prisma.messages.findMany({
			where: {
				OR: [
					{ senderId: from, recieverId: to },
					{ senderId: to, recieverId: from },
				],
			},
			orderBy: { id: 'asc' },
			include: { replyTo: replyToSelect },
		});
		const unreadMessages = [];

		messages.forEach((message, index) => {
			if (message.messageStatus !== 'read' && message.senderId === to) {
				messages[index].messageStatus = 'read';
				unreadMessages.push(message.id);
			}
		});

		if (unreadMessages.length && onlineUsers.has(from)) {
			await prisma.messages.updateMany({
				where: { id: { in: unreadMessages } },
				data: { messageStatus: 'read' },
			});
		}

		res.status(200).json({ messages });
	} catch (err) {
		next(err);
	}
};

export const addMessage = async (req, res, next) => {
	try {
		const prisma = getPrismaInstance();
		const from = req.userId;
		const to = parseId(req.body.to);
		const { message } = req.body;
		const replyToId = req.body.replyToId ? parseId(req.body.replyToId) : null;

		if (!to || typeof message !== 'string' || !message.trim()) {
			return res.status(400).send('To and Message are required.');
		}
		if (message.length > MAX_TEXT_LENGTH) {
			return res
				.status(400)
				.send(`Message is longer than ${MAX_TEXT_LENGTH} characters.`);
		}

		// A reply must point at a message in this same conversation.
		if (replyToId) {
			const original = await prisma.messages.findUnique({
				where: { id: replyToId },
				select: { senderId: true, recieverId: true },
			});
			const sameChat =
				original &&
				isParticipant(original, from) &&
				isParticipant(original, to);
			if (!sameChat) return res.status(400).send('Invalid reply.');
		}

		const newMessage = await prisma.messages.create({
			data: {
				message,
				sender: { connect: { id: from } },
				reciever: { connect: { id: to } },
				messageStatus: onlineUsers.get(to) ? 'delivered' : 'sent',
				...(replyToId ? { replyTo: { connect: { id: replyToId } } } : {}),
			},
			include: { sender: true, reciever: true, replyTo: replyToSelect },
		});
		return res.status(201).send({ message: newMessage });
	} catch (err) {
		next(err);
	}
};

export const getInitialContactsWithMessages = async (req, res, next) => {
	try {
		const userId = req.userId;
		const prisma = getPrismaInstance();
		const user = await prisma.user.findUnique({
			where: { id: userId },
			include: {
				sentMessages: {
					include: { reciever: true, sender: true },
					orderBy: { createdAt: 'desc' },
				},
				recievedMessages: {
					include: { reciever: true, sender: true },
					orderBy: { createdAt: 'desc' },
				},
			},
		});
		if (!user) return res.status(404).send('User not found.');

		const messages = [...user.sentMessages, ...user.recievedMessages];
		messages.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
		const users = new Map();
		const messageStatusChange = [];

		messages.forEach((msg) => {
			const isSender = msg.senderId === userId;
			const calculatedId = isSender ? msg.recieverId : msg.senderId;
			if (msg.messageStatus === 'sent' && onlineUsers.has(calculatedId)) {
				messageStatusChange.push(msg.id);
			}
			if (!users.get(calculatedId)) {
				const {
					id,
					type,
					message,
					messageStatus,
					createdAt,
					senderId,
					recieverId,
				} = msg;
				let contact = {
					messageId: id,
					type,
					message,
					messageStatus,
					createdAt,
					senderId,
					recieverId,
				};
				if (isSender) {
					contact = {
						...contact,
						...msg.reciever,
						totalUnreadMessages: 0,
					};
				} else {
					contact = {
						...contact,
						...msg.sender,
						totalUnreadMessages: messageStatus !== 'read' ? 1 : 0,
					};
				}
				users.set(calculatedId, contact);
			} else if (msg.messageStatus !== 'read' && !isSender) {
				const contact = users.get(calculatedId);
				users.set(calculatedId, {
					...contact,
					totalUnreadMessages: contact.totalUnreadMessages + 1,
				});
			}
		});

		if (messageStatusChange.length) {
			await prisma.messages.updateMany({
				where: { id: { in: messageStatusChange } },
				data: { messageStatus: 'delivered' },
			});
		}

		return res.status(200).json({
			users: Array.from(users.values()),
			onlineUsers: Array.from(onlineUsers.keys()),
		});
	} catch (err) {
		next(err);
	}
};

const addFileMessage = (type, folder) => async (req, res, next) => {
	try {
		if (!req.file) return res.status(400).send('File is required.');
		const to = parseId(req.query.to);
		if (!to) return res.status(400).send('To is required.');

		const fileUrl = await saveUpload(req.file, folder);
		const prisma = getPrismaInstance();
		const message = await prisma.messages.create({
			data: {
				message: fileUrl,
				sender: { connect: { id: req.userId } },
				reciever: { connect: { id: to } },
				type,
			},
			include: { sender: true, reciever: true },
		});
		return res.status(201).json({ message });
	} catch (err) {
		next(err);
	}
};

export const addAudioMessage = addFileMessage('audio', 'recordings');
export const addImageMessage = addFileMessage('image', 'images');

// Edit your own text message.
export const editMessage = async (req, res, next) => {
	try {
		const id = parseId(req.params.id);
		const { message } = req.body;
		if (!id) return res.status(400).send('Invalid message id.');
		if (typeof message !== 'string' || !message.trim()) {
			return res.status(400).send('Message is required.');
		}
		if (message.length > MAX_TEXT_LENGTH) {
			return res
				.status(400)
				.send(`Message is longer than ${MAX_TEXT_LENGTH} characters.`);
		}

		const prisma = getPrismaInstance();
		const existing = await prisma.messages.findUnique({ where: { id } });
		if (!existing) return res.status(404).send('Message not found.');
		if (existing.senderId !== req.userId) {
			return res.status(403).send('You can only edit your own messages.');
		}
		if (existing.type !== 'text') {
			return res.status(400).send('Only text messages can be edited.');
		}

		const updated = await prisma.messages.update({
			where: { id },
			data: { message, editedAt: new Date() },
			include: { replyTo: replyToSelect },
		});
		notifyUser(existing.recieverId, 'message-updated', updated);
		return res.status(200).json({ message: updated });
	} catch (err) {
		next(err);
	}
};

// Toggle an emoji reaction on any message in your conversations.
export const reactToMessage = async (req, res, next) => {
	try {
		const id = parseId(req.params.id);
		const { emoji } = req.body;
		if (!id) return res.status(400).send('Invalid message id.');
		if (!ALLOWED_REACTIONS.includes(emoji)) {
			return res.status(400).send('Reaction not allowed.');
		}

		const prisma = getPrismaInstance();
		const existing = await prisma.messages.findUnique({ where: { id } });
		if (!existing || !isParticipant(existing, req.userId)) {
			return res.status(404).send('Message not found.');
		}

		const reactions = { ...(existing.reactions || {}) };
		const users = new Set(reactions[emoji] || []);
		if (users.has(req.userId)) users.delete(req.userId);
		else users.add(req.userId);
		if (users.size) reactions[emoji] = [...users];
		else delete reactions[emoji];

		const updated = await prisma.messages.update({
			where: { id },
			data: { reactions },
			include: { replyTo: replyToSelect },
		});
		notifyUser(otherParticipant(existing, req.userId), 'message-updated', updated);
		return res.status(200).json({ message: updated });
	} catch (err) {
		next(err);
	}
};
