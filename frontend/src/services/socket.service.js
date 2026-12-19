import { io } from 'socket.io-client';
import { getSocketServerUrl } from '../utils/networkConfig';

/**
 * Socket.io Client Service — Realtime Socket Connection Handler
 */
let socket = null;

export const initSocketClient = () => {
    if (!socket) {
        socket = io(getSocketServerUrl(), {
            withCredentials: true,
            autoConnect: false,
            transports: ['websocket', 'polling']
        });

        socket.on('connect', () => {
            if (import.meta.env.DEV) {
                console.debug('Socket connected:', socket.id);
            }
        });

        socket.on('disconnect', (reason) => {
            if (import.meta.env.DEV) {
                console.debug('Socket disconnected:', reason);
            }
        });
    }

    return socket;
};

export const getSocket = () => {
    if (!socket) {
        return initSocketClient();
    }
    return socket;
};

export const connectSocket = () => {
    const s = getSocket();
    if (!s.connected) {
        s.connect();
    }
};

export const disconnectSocket = () => {
    if (socket && socket.connected) {
        socket.disconnect();
    }
};
