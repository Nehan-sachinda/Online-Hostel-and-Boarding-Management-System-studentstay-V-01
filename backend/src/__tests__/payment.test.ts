import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../testSetup';
import { User, Hostel, Room, Booking, RentInvoice, RentPayment } from '../models';

describe('Payment Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentstay-test');
  });

  afterAll(async () => {
    await RentPayment.deleteMany({});
    await RentInvoice.deleteMany({});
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
  let invoiceId: string;

  describe('Payment Record Updates Invoice Status Flow', () => {
    it('should setup: register student', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          fullName: 'Payment Student',
          email: 'payment.student@example.com',
          password: 'password123',
          phone: '+94771234600',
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
          fullName: 'Payment Manager',
          email: 'payment.manager@example.com',
          password: 'password123',
          phone: '+94771234601',
          role: 'manager',
        });

      expect(res.status).toBe(201);
      managerToken = res.body.data.token;
      const managerId = res.body.data.user._id;
    });

    it('should setup: create hostel, room, and booking', async () => {
      // Create hostel
      const hostelRes = await request(app)
        .post('/api/hostels')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Payment Test Hostel',
          addressText: '789 Payment Ave',
          cityArea: 'Colombo',
          genderType: 'male',
          location: { type: 'Point', coordinates: [79.8612, 6.9271] },
        });

      hostelId = hostelRes.body.data._id;
      await Hostel.findByIdAndUpdate(hostelId, { status: 'published' });

      // Create room
      const roomRes = await request(app)
        .post(`/api/hostels/${hostelId}/rooms`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          roomNo: '202',
          type: 'single',
          capacity: 1,
          priceMonthly: 20000,
        });

      roomId = roomRes.body.data._id;

      // Create booking
      const bookingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          hostelId,
          roomId,
          moveInDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });

      bookingId = bookingRes.body.data._id;

      // Approve and check-in booking
      await request(app)
        .post(`/api/bookings/${bookingId}/approve`)
        .set('Authorization', `Bearer ${managerToken}`);

      await request(app)
        .post(`/api/bookings/${bookingId}/check-in`)
        .set('Authorization', `Bearer ${managerToken}`);
    });

    it('should manager generate rent invoice', async () => {
      // Create invoice directly (since there's no POST /api/payments endpoint for creation)
      const invoice = await RentInvoice.create({
        studentId,
        hostelId,
        month: '2026-02',
        amountDue: 20000,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: 'due',
      });

      invoiceId = invoice._id.toString();
      
      expect(invoice.status).toBe('due');
    });

    it('should manager record payment and update invoice to paid', async () => {
      const res = await request(app)
        .post('/api/rent/record-offline')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          invoiceId,
          amount: 20000,
          method: 'bank',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.invoice.status).toBe('paid');
    });

    it('should verify RentPayment document was created', async () => {
      const payment = await RentPayment.findOne({ invoiceId });
      
      expect(payment).toBeDefined();
      expect(payment?.amount).toBe(20000);
      expect(payment?.method).toBe('bank');
      expect(payment?.status).toBe('success');
    });

    it('should student see paid invoice in my-invoices', async () => {
      const res = await request(app)
        .get('/api/rent/invoices/my')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      
      const invoice = res.body.data.find((inv: any) => inv._id === invoiceId);
      expect(invoice).toBeDefined();
      expect(invoice.status).toBe('paid');
    });

    it('should handle partial payment correctly', async () => {
      // Create new invoice directly
      const newInvoice = await RentInvoice.create({
        studentId,
        hostelId,
        month: '2026-03',
        amountDue: 20000,
        dueDate: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
        status: 'due',
      });

      const newInvoiceId = newInvoice._id.toString();

      // Record partial payment
      const res = await request(app)
        .post('/api/rent/record-offline')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          invoiceId: newInvoiceId,
          amount: 10000,
          method: 'cash',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.invoice.status).toBe('partial');
    });
  });
});
