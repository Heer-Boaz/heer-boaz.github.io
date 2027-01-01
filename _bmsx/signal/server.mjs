// A room per path: what one connection sends reaches the others on the same path, unread.
// It keeps nothing and knows nothing of what passes through.
import { WebSocketServer } from 'ws';

const rooms = new Map();
new WebSocketServer({ port: Number(process.env.PORT ?? 8787) }).on('connection', (socket, request) => {
	const path = request.url;
	const room = rooms.get(path) ?? new Set();
	rooms.set(path, room);
	room.add(socket);
	socket.on('message', (data, binary) => {
		for (const other of room) if (other !== socket) other.send(data, { binary });
	});
	socket.on('close', () => {
		room.delete(socket);
		if (room.size === 0) rooms.delete(path);
	});
});
