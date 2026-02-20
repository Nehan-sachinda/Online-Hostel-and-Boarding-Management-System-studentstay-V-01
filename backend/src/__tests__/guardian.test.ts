import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../testSetup';
import { User, GuardianLink } from '../models';

describe('Guardian Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentstay-test');
  });

  afterAll(async () => {
    await GuardianLink.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  let studentToken: string;
  let studentId: string;
  let parentToken: string;
  let parentId: string;
  let inviteCode: string;

  describe('Guardian Invite -> Accept -> Linked Students Flow', () => {
    it('should setup: register student', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Guardian Student',
          email: 'guardian.student@example.com',
          password: 'password123',
          phone: '+94771234590',
          role: 'student',
        });

      expect(res.status).toBe(201);
      studentToken = res.body.data.token;
      studentId = res.body.data.user._id;
    });

    it('should setup: register parent', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Guardian Parent',
          email: 'guardian.parent@example.com',
          password: 'password123',
          phone: '+94771234591',
          role: 'parent',
        });

      expect(res.status).toBe(201);
      parentToken = res.body.data.token;
      parentId = res.body.data.user._id;
    });

    it('should allow student to create guardian invite', async () => {
      const res = await request(app)
        .post('/api/guardian/invite')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          parentEmail: 'guardian.parent@example.com',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      
      inviteCode = res.body.data.token;
    });

    it('should allow parent to accept invite', async () => {
      const res = await request(app)
        .post('/api/guardian/accept')
        .set('Authorization', `Bearer ${parentToken}`)
        .send({
          token: inviteCode,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should return student in parent linked-students query', async () => {
      const res = await request(app)
        .get('/api/guardian/linked-students')
        .set('Authorization', `Bearer ${parentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      
      const student = res.body.data[0];
      expect(student.studentId).toBe(studentId);
      expect(student.status).toBe('active');
    });

    it('should return parent in student my-guardian query', async () => {
      const res = await request(app)
        .get('/api/guardian/my-guardians')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].parentId).toBe(parentId);
      expect(res.body.data[0].status).toBe('active');
    });

    it('should reject accepting invite with invalid code', async () => {
      const res = await request(app)
        .post('/api/guardian/accept')
        .set('Authorization', `Bearer ${parentToken}`)
        .send({
          token: 'INVALID123',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
