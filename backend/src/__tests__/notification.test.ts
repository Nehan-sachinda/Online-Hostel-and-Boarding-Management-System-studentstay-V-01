import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../testSetup';
import { User, Hostel, Room, Booking, Notification } from '../models';

describe('Notification Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentstay-test');
  });

  afterAll(async () => {
    await Notification.deleteMany({});
    await Booking.deleteMany({});
    await Room.deleteMany({});
    await Hostel.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  let studentToken: string;
  let studentId: string;
  let managerToken: string;
  let hostelId: string;
  let roomId: string;
  let bookingId: string;

  describe('Notifications After Booking Approval Flow', () => {
    it('should setup: register student', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Notification Student',
          email: 'notification.student@example.com',
          password: 'password123',
          phone: '+94771234610',
          role: 'student',
        });

      expect(res.status).toBe(201);
      studentToken = res.body.data.token;
      studentId = res.body.data.user._id;
    });

    it('should setup: register manager', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Notification Manager',
          email: 'notification.manager@example.com',
          password: 'password123',
          phone: '+94771234611',
          role: 'manager',
        });

      expect(res.status).toBe(201);
      managerToken = res.body.data.token;
      const managerId = res.body.data.user._id;
    });

    it('should setup: create hostel and room', async () => {
      const hostelRes = await request(app)
        .post('/api/hostels')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Notification Test Hostel',
          addressText: '999 Notification Lane',
          cityArea: 'Colombo',
          genderType: 'male',
          location: { type: 'Point', coordinates: [79.8612, 6.9271] },
        });

      hostelId = hostelRes.body.data._id;
      await Hostel.findByIdAndUpdate(hostelId, { status: 'published' });

      const roomRes = await request(app)
        .post(`/api/hostels/${hostelId}/rooms`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          roomNo: '303',
          type: 'single',
          capacity: 1,
          priceMonthly: 18000,
        });

      roomId = roomRes.body.data._id;
    });

    it('should student create booking request', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          hostelId,
          roomId,
          moveInDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      expect(res.status).toBe(201);
      bookingId = res.body.data._id;
    });

    it('should manager approve booking and trigger notification', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('approved');
    });

    it('should student receive booking approval notification', async () => {
      const res = await request(app)
        .get('/api/notifications/my')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notifications.length).toBeGreaterThan(0);
      
      const bookingNotification = res.body.data.notifications.find(
        (n: any) => n.type === 'booking' && n.title.toLowerCase().includes('approved')
      );
      
      expect(bookingNotification).toBeDefined();
      expect(bookingNotification.isRead).toBe(false);
    });

    it('should mark notification as read', async () => {
      // Get notifications first
      const listRes = await request(app)
        .get('/api/notifications/my')
        .set('Authorization', `Bearer ${studentToken}`);

      const notification = listRes.body.data.notifications[0];
      const notificationId = notification._id;

      // Mark as read
      const res = await request(app)
        .post(`/api/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.notification.isRead).toBe(true);
    });

    it('should mark all notifications as read', async () => {
      // Create another booking to trigger another notification
      await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          hostelId,
          roomId,
          moveInDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        });

      // Mark all as read
      const res = await request(app)
        .post('/api/notifications/read-all')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify all are read
      const listRes = await request(app)
        .get('/api/notifications/my')
        .set('Authorization', `Bearer ${studentToken}`);

      const allRead = listRes.body.data.notifications.every((n: any) => n.isRead === true);
      expect(allRead).toBe(true);
    });

    it('should filter unread notifications', async () => {
      // Create another room so we can make a fresh requested booking (same-room duplicate is blocked)
      const roomRes = await request(app)
        .post(`/api/hostels/${hostelId}/rooms`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          roomNo: '304',
          type: 'single',
          capacity: 1,
          priceMonthly: 18500,
        });

      expect(roomRes.status).toBe(201);
      const roomId2 = roomRes.body.data._id;

      // Create new notification by rejecting a requested booking
      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          hostelId,
          roomId: roomId2,
          moveInDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
        });

      expect(bookingRes.status).toBe(201);
      const newBookingId = bookingRes.body.data._id;

      const rejectRes = await request(app)
        .post(`/api/bookings/${newBookingId}/reject`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ reason: 'Room no longer available' });

      expect(rejectRes.status).toBe(200);

      // Filter unread
      const res = await request(app)
        .get('/api/notifications/my?filter=unread')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.notifications.length).toBeGreaterThan(0);
      
      const allUnread = res.body.data.notifications.every((n: any) => n.isRead === false);
      expect(allUnread).toBe(true);
    });
  });
});
