import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Load environment variables before anything reads process.env
dotenv.config();

import connectDB from './config/db';

// ─── Route imports ───────────────────────────────────────────────────
import authRoutes from './routes/auth.routes';
import guardianRoutes from './routes/guardian.routes';
import hostelRoutes from './routes/hostel.routes';
import adminHostelRoutes from './routes/admin.hostel.routes';
import adminUserRoutes from './routes/admin.user.routes';
import adminAnalyticsRoutes from './routes/admin.analytics.routes';
import { hostelRoomRouter, roomRouter } from './routes/room.routes';
import bookingRoutes from './routes/booking.routes';
import paymentRoutes from './routes/payment.routes';
import userRoutes from './routes/user.routes';
import complaintRoutes from './routes/complaint.routes';
import leaveRoutes from './routes/leave.routes';
import entryExitRoutes from './routes/entryExit.routes';
import reviewRoutes from './routes/review.routes';
import notificationRoutes from './routes/notification.routes';

// ─── Middleware imports ──────────────────────────────────────────────
import { errorHandler } from './middleware/error.middleware';
import { notFoundHandler } from './middleware/notFound.middleware';

// ─── App setup ───────────────────────────────────────────────────────

const app: Application = express();
const PORT = process.env.PORT || 5000;

// Security & parsing
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health check ────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ─── API Routes ──────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/guardian', guardianRoutes);
app.use('/api/hostels', hostelRoutes);
app.use('/api/admin/hostels', adminHostelRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/analytics', adminAnalyticsRoutes);
app.use('/api/hostels/:hostelId/rooms', hostelRoomRouter);
app.use('/api/rooms', roomRouter);
app.use('/api/bookings', bookingRoutes);
app.use('/api/rent', paymentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/entry-exit', entryExitRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);

// ─── Error handling (order matters — these must be last) ─────────────

// Catch any request that didn't match a route above
app.use(notFoundHandler);

// Centralized error handler (Express requires all 4 params to detect it)
app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────────────

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log('');
      console.log('='.repeat(50));
      console.log('🚀 StudentStay Backend Server');
      console.log('='.repeat(50));
      console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Server:      http://localhost:${PORT}`);
      console.log(`💚 Health:      http://localhost:${PORT}/health`);
      console.log(`📡 API Base:    http://localhost:${PORT}/api`);
      console.log('='.repeat(50));
      console.log('');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
