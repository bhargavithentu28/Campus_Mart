import express from 'express';
import http from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Import REST Routes
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import collegeRoutes from './routes/collegeRoutes';
import departmentRoutes from './routes/departmentRoutes';
import categoryRoutes from './routes/categoryRoutes';
import productRoutes from './routes/productRoutes';
import wishlistRoutes from './routes/wishlistRoutes';
import reviewRoutes from './routes/reviewRoutes';
import reportRoutes from './routes/reportRoutes';
import notificationRoutes from './routes/notificationRoutes';
import searchRoutes from './routes/searchRoutes';
import uploadRoutes from './routes/uploadRoutes';
import chatRoutes from './routes/chatRoutes';
import adminRoutes from './routes/adminRoutes';

import { validateEnv, isDemoMode } from './config/env';
import { prisma } from './infrastructure/database/prisma';

if (!process.env.VERCEL) {
  dotenv.config();
}
validateEnv();

const app = express();
app.set('trust proxy', 1);

const server = http.createServer(app);

const IS_PROD = process.env.NODE_ENV === 'production';

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (IS_PROD && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter((origin): origin is string => Boolean(origin));

const vercelDeploymentOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''
]
  .map(normalizeOrigin)
  .filter((origin): origin is string => Boolean(origin));

const devOrigins = IS_PROD ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];

const ALLOWED_ORIGINS = new Set<string>([
  ...configuredOrigins,
  ...vercelDeploymentOrigins,
  ...devOrigins
]);

const PORT = process.env.PORT || 5000;
const BODY_LIMIT = process.env.VERCEL ? '4mb' : '15mb';

const corsOriginHandler = (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
  if (!origin) return callback(null, true);
  const normalized = normalizeOrigin(origin);
  if (normalized && ALLOWED_ORIGINS.has(normalized)) {
    return callback(null, true);
  }
  return callback(null, false);
};

const io = new Server(server, {
  cors: {
    origin: corsOriginHandler,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 20000,
  pingInterval: 25000,
  connectionStateRecovery: {}
});

// Security & Global Middlewares
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: corsOriginHandler,
    credentials: true
  })
);
app.use(cookieParser());
app.use(express.json({ limit: BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));

// REST API v1 Core Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/colleges', collegeRoutes);
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/admin', adminRoutes);

// Health Checks
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'CampusMart REST API v1 Core Services',
    runtime: process.env.VERCEL ? 'vercel-fluid' : 'node-local',
    demoMode: isDemoMode(),
    database: isDemoMode() ? 'disabled (demo-mode)' : 'postgresql',
    timestamp: new Date()
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'CampusMart REST API v1 Core Services',
    runtime: process.env.VERCEL ? 'vercel-fluid' : 'node-local',
    demoMode: isDemoMode(),
    database: isDemoMode() ? 'disabled (demo-mode)' : 'postgresql',
    timestamp: new Date()
  });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'CampusMart REST API v1 Core Services',
    runtime: process.env.VERCEL ? 'vercel-fluid' : 'node-local',
    demoMode: isDemoMode(),
    database: isDemoMode() ? 'disabled (demo-mode)' : 'postgresql',
    timestamp: new Date()
  });
});

// Structured JSON 404 for unknown API paths
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Socket.io Real-time Gateway
const onlineUsers = new Map<string, string>(); // userId -> socketId

io.on('connection', (socket: Socket) => {
  console.log(`📡 Socket connected: ${socket.id}`);

  socket.on('register_user', (userId: string) => {
    if (userId) {
      onlineUsers.set(userId, socket.id);
      io.emit('online_users_list', Array.from(onlineUsers.keys()));
    }
  });

  socket.on('join_chat', (chatId: string) => {
    if (chatId) {
      socket.join(chatId);
    }
  });

  socket.on(
    'send_message',
    (data: {
      chatId: string;
      senderId: string;
      text: string;
      image?: string;
      file?: string;
      createdAt?: string;
      _id?: string;
    }) => {
      if (data?.chatId) {
        socket.to(data.chatId).emit('message_received', data);
      }
    }
  );

  socket.on('typing', (data: { chatId: string; userId: string; isTyping: boolean }) => {
    if (data?.chatId) {
      socket.to(data.chatId).emit('typing_status', data);
    }
  });

  socket.on('read_messages', (data: { chatId: string; userId: string }) => {
    if (data?.chatId) {
      socket.to(data.chatId).emit('messages_read', data);
    }
  });

  socket.on('disconnect', () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit('online_users_list', Array.from(onlineUsers.keys()));
  });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload too large. Use Cloudinary upload or smaller images (under 4 MB).'
    });
  }
  console.error('❌ Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Graceful Shutdown for Fluid Compute scale-down / local stops
process.on('SIGTERM', () => {
  prisma.$disconnect().catch(() => {});
  if (server.listening) {
    server.close();
  }
});

// Local Standalone Server Startup (skipped when running under Vercel runtime)
if (!process.env.VERCEL) {
  const portNumber = Number(PORT) || 5000;
  server.listen(portNumber, '0.0.0.0', () => {
    console.log('\x1b[35m%s\x1b[0m', `🚀 ==========================================`);
    console.log('\x1b[35m%s\x1b[0m', `🚀 CAMPUSMART API SERVER RUNNING ON PORT ${portNumber} (0.0.0.0)`);
    console.log('\x1b[35m%s\x1b[0m', `🚀 CORE SERVICES & REPOSITORIES ACTIVE`);
    console.log('\x1b[35m%s\x1b[0m', `🚀 ==========================================`);
  });
}

export { app, server, io };
export default server;
