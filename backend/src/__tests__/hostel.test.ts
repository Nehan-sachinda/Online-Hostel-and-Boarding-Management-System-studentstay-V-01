import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../testSetup';
import { User, Hostel } from '../models';

describe('Hostel Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentstay-test');
  });

  afterAll(async () => {
    await Hostel.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  let managerToken: string;
  let managerId: string;
  let adminToken: string;
  let hostelId: string;

  describe('Hostel Approval Flow', () => {
    it('should register a manager', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Test Manager',
          email: 'manager@example.com',
          password: 'password123',
          phone: '+94771234570',
          role: 'manager',
        });

      expect(res.status).toBe(201);
      managerToken = res.body.data.token;
      managerId = res.body.data.user._id;
    });

    it('should register an admin', async () => {
      // Admin role cannot be registered via API, so create manually
      const { hashPassword } = await import('../utils/password');
      const passwordHash = await hashPassword('password123');
      
      const admin = await User.create({
        fullName: 'Test Admin',
        email: 'admin@example.com',
        phone: '+94771234571',
        passwordHash,
        role: 'admin',
        status: 'active',
      });

      // Login to get token
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'password123',
        });

      expect(res.status).toBe(200);
      adminToken = res.body.data.token;
    });

    it('should allow manager to create a hostel', async () => {
      const res = await request(app)
        .post('/api/hostels')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Test Hostel',
          addressText: '123 Test Street',
          cityArea: 'Colombo',
          genderType: 'male',
          location: {
            type: 'Point',
            coordinates: [79.8612, 6.9271],
          },
          amenities: ['wifi', 'parking'],
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Test Hostel');
      expect(res.body.data.status).toBe('draft');
      
      hostelId = res.body.data._id;
    });

    it('should not show pending hostel in public list', async () => {
      const res = await request(app).get('/api/hostels/public');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      
      const foundHostel = res.body.data.find((h: any) => h._id === hostelId);
      expect(foundHostel).toBeUndefined();
    });

    it('should allow admin to approve hostel', async () => {
      // First submit for review
      await request(app)
        .post(`/api/hostels/${hostelId}/submit`)
        .set('Authorization', `Bearer ${managerToken}`);

      // Then approve
      const res = await request(app)
        .post(`/api/admin/hostels/${hostelId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('published');
    });

    it('should show approved hostel in public list', async () => {
      const res = await request(app).get('/api/hostels/public');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      
      const hostel = res.body.data.find((h: any) => h._id === hostelId);
      expect(hostel).toBeDefined();
      expect(hostel.name).toBe('Test Hostel');
      expect(hostel.status).toBe('published');
    });

    it('should reject non-admin trying to approve hostel', async () => {
      const res = await request(app)
        .post(`/api/admin/hostels/${hostelId}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });
});
