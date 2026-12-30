import { io, Socket } from 'socket.io-client';

const configuredUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_URL?.trim()
    : undefined;

const SOCKET_URL = configuredUrl
  ? configuredUrl.replace(/\/+$/, '').replace(/\/api\/v1\/?$/, '')
  : undefined;

// Use WebSocket transport directly (required on Vercel Functions Fluid Compute)
// with exponential backoff reconnection for function max-duration closes.
const socketOptions = {
  autoConnect: false,
  withCredentials: true,
  transports: ['websocket'] as string[],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 30000,
  timeout: 20000
};

export const socket: Socket = SOCKET_URL ? io(SOCKET_URL, socketOptions) : io(socketOptions);
