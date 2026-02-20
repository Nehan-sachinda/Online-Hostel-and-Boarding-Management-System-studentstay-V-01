import express, { Express } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import guardianRoutes from './routes/guardian.routes';
import hostelRoutes from './routes/hostel.routes';
import { hostelRoomRouter, roomRouter } from './routes/room.routes';
import bookingRoutes from './routes/booking.routes';
import paymentRoutes from './routes/payment.routes';
import complaintRoutes from './routes/complaint.routes';
import leaveRoutes from './routes/leave.routes';
import entryExitRoutes from './routes/entryExit.routes';
import reviewRoutes from './routes/review.routes';
import notificationRoutes from './routes/notification.routes';
import adminUserRoutes from './routes/admin.user.routes';
import adminHostelRoutes from './routes/admin.hostel.routes';
import adminAnalyticsRoutes from './routes/admin.analytics.routes';
import { errorHandler } from './middleware/error.middleware';

export const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/guardian', guardianRoutes);
app.use('/api/hostels', hostelRoutes);
app.use('/api/hostels/:hostelId/rooms', hostelRoomRouter);
app.use('/api/rooms', roomRouter);
app.use('/api/bookings', bookingRoutes);
app.use('/api/rent', paymentRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/entry-exit', entryExitRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/hostels', adminHostelRoutes);
app.use('/api/admin/analytics', adminAnalyticsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Error handler
app.use(errorHandler);
