import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../testSetup';
import { User, Hostel, Room, Booking } from '../models';

describe('Booking Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentstay-test');
  });

  afterAll(async () => {
    await Booking.deleteMany({});
    await Room.deleteMany({});
    await Hostel.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  let studentToken: string;
  let studentId: string;
  let managerToken: string;
  let managerId: string;
  let hostelId: string;
  let roomId: string;
  let bookingId: string;

  describe('Booking Request -> Approve -> Check-in Flow', () => {
    it('should setup: register student', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Booking Student',
          email: 'booking.student@example.com',
          password: 'password123',
          phone: '+94771234580',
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
          fullName: 'Booking Manager',
          email: 'booking.manager@example.com',
          password: 'password123',
          phone: '+94771234581',
          role: 'manager',
        });

      expect(res.status).toBe(201);
      managerToken = res.body.data.token;
      managerId = res.body.data.user._id;
    });

    it('should setup: create and approve hostel', async () => {
      const hostelRes = await request(app)
        .post('/api/hostels')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Booking Test Hostel',
          addressText: '456 Booking St',
          cityArea: 'Colombo',
          genderType: 'male',
          location: { type: 'Point', coordinates: [79.8612, 6.9271] },
        });

      expect(hostelRes.status).toBe(201);
      hostelId = hostelRes.body.data._id;
      expect(hostelId).toBeDefined();

      // Manually publish hostel
      await Hostel.findByIdAndUpdate(hostelId, { status: 'published' });
      
      // Verify hostel exists and is published
      const verifyHostel = await Hostel.findById(hostelId);
      expect(verifyHostel).toBeTruthy();
      expect(verifyHostel?.status).toBe('published');
    });

    it('should setup: create room', async () => {
      const res = await request(app)
        .post(`/api/hostels/${hostelId}/rooms`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          roomNo: '101',
          type: 'single',
          capacity: 1,
          priceMonthly: 15000,
        });

      expect(res.status).toBe(201);
      roomId = res.body.data._id;
    });

    it('should allow student to create booking request', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          hostelId,
          roomId,
          moveInDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('requested');
      
      bookingId = res.body.data._id;
    });

    it('should allow manager to approve booking', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('approved');
    });

    it('should allow manager to check-in approved booking', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/check-in`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('checked_in');
      expect(res.body.data.checkInAt).toBeDefined();
    });

    it('should reject student trying to approve their own booking', async () => {
      const res = await request(app)
        .post(`/api/bookings/${bookingId}/approve`)
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should get my bookings as student', async () => {
      const res = await request(app)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);

      const booking = res.body.data.find((b: any) => b._id === bookingId);
      expect(booking.status).toBe('checked_in');
    });
  });
});
