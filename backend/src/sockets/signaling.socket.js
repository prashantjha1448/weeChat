import { getIceServersConfig } from '../config/webrtc.config.js';

/**
 * WebRTC Signaling Socket Handler — Realtime WebSockets (Web & Mobile Interop)
 * Handlers: get-ice-servers, webrtc:offer, webrtc:answer, webrtc:ice
 */
export const registerSignalingHandlers = (io, socket) => {
    const user = socket.user;

    // 0. Fast ICE/TURN Config lookup over active Socket.IO connection
    socket.on('get-ice-servers', (callback) => {
        if (typeof callback === 'function') {
            callback(getIceServersConfig(user?._id || 'guest'));
        }
    });

    // 1. Relay SDP Offer to Peer (Enforces room membership)
    socket.on('webrtc:offer', (data) => {
        const { roomId, offer } = data || {};
        if (!roomId || !offer || !socket.rooms.has(roomId)) return;
        console.log(`📤 Relaying WebRTC Offer from ${user.name} in Room ${roomId}`);
        socket.to(roomId).emit('webrtc:offer', {
            roomId,
            offer,
            senderId: user._id
        });
    });

    // 2. Relay SDP Answer to Caller Peer (Enforces room membership)
    socket.on('webrtc:answer', (data) => {
        const { roomId, answer } = data || {};
        if (!roomId || !answer || !socket.rooms.has(roomId)) return;
        console.log(`📥 Relaying WebRTC Answer from ${user.name} in Room ${roomId}`);
        socket.to(roomId).emit('webrtc:answer', {
            roomId,
            answer,
            senderId: user._id
        });
    });

    // 3. Relay ICE Candidates for NAT Traversal (Enforces room membership)
    socket.on('webrtc:ice', (data) => {
        const { roomId, candidate } = data || {};
        if (!roomId || !candidate || !socket.rooms.has(roomId)) return;
        socket.to(roomId).emit('webrtc:ice', {
            roomId,
            candidate,
            senderId: user._id
        });
    });
};
