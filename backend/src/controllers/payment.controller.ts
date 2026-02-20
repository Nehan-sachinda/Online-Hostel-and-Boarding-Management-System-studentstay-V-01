import { Request, Response } from 'express';
import mongoose from 'mongoose';
import RentInvoice from '../models/RentInvoice';
import RentPayment from '../models/RentPayment';
import Hostel from '../models/Hostel';
import GuardianLink from '../models/GuardianLink';

// ─── Helpers ─────────────────────────────────────────────────────────

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

/**
 * Sum successful payments for an invoice and update its status accordingly.
 */
const refreshInvoiceStatus = async (invoiceId: string): Promise<void> => {
  const invoice = await RentInvoice.findById(invoiceId);
  if (!invoice) return;

  const totalPaid = await RentPayment.aggregate([
    {
      $match: {
        invoiceId: new mongoose.Types.ObjectId(invoiceId),
        status: 'success',
      },
    },
    { $group: { _id: null, sum: { $sum: '$amount' } } },
  ]);

  const paid = totalPaid.length > 0 ? totalPaid[0].sum : 0;

  if (paid >= invoice.amountDue) {
    invoice.status = 'paid';
  } else if (paid > 0) {
    invoice.status = 'partial';
  }
  // Don't downgrade 'overdue' → 'due' here; that's a scheduled job concern.

  await invoice.save();
};

/**
 * Attach payment history to an array of invoice docs (lean).
 */
const attachPayments = async (invoices: any[]) => {
  const ids = invoices.map((i) => i._id);
  const payments = await RentPayment.find({ invoiceId: { $in: ids } })
    .populate('paidById', 'fullName email')
    .populate('recordedByManagerId', 'fullName')
    .sort({ createdAt: -1 })
    .lean();

  const map = new Map<string, any[]>();
  for (const p of payments) {
    const key = p.invoiceId.toString();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(p);
  }

  return invoices.map((inv) => ({
    ...inv,
    payments: map.get(inv._id.toString()) ?? [],
  }));
};

// =====================================================================
// STUDENT ENDPOINTS
// =====================================================================

// ─── GET /api/rent/invoices/my ──────────────────────────────────────

export const getMyInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const invoices = await RentInvoice.find({ studentId })
      .populate('hostelId', 'name addressText cityArea')
      .sort({ month: -1 })
      .lean();

    const withPayments = await attachPayments(invoices);

    res.json({ success: true, data: withPayments });
  } catch (err: any) {
    console.error('getMyInvoices error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/rent/pay  (student pays own invoice) ─────────────────

export const studentPay = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { invoiceId, amount, method } = req.body;

    if (!invoiceId || !isObjectId(invoiceId)) {
      res.status(400).json({ success: false, error: 'Valid invoiceId is required' });
      return;
    }
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      res.status(400).json({ success: false, error: 'Amount must be a positive number' });
      return;
    }
    if (!['card', 'bank', 'cash'].includes(method)) {
      res.status(400).json({ success: false, error: 'Method must be card, bank, or cash' });
      return;
    }

    // Invoice must belong to this student
    const invoice = await RentInvoice.findById(invoiceId);
    if (!invoice || invoice.studentId.toString() !== studentId) {
      res.status(404).json({ success: false, error: 'Invoice not found' });
      return;
    }
    if (invoice.status === 'paid') {
      res.status(400).json({ success: false, error: 'Invoice is already fully paid' });
      return;
    }

    const payment = await RentPayment.create({
      invoiceId,
      studentId,
      hostelId: invoice.hostelId,
      paidByRole: 'student',
      paidById: studentId,
      amount,
      method,
      status: 'success',
    });

    await refreshInvoiceStatus(invoiceId);

    const updated = await RentInvoice.findById(invoiceId).lean();

    res.status(201).json({
      success: true,
      message: 'Payment recorded',
      data: { payment, invoice: updated },
    });
  } catch (err: any) {
    console.error('studentPay error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// PARENT ENDPOINTS
// =====================================================================

// ─── GET /api/rent/invoices/linked/:studentId ───────────────────────

export const getLinkedStudentInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { studentId } = req.params;

    if (!isObjectId(studentId)) {
      res.status(400).json({ success: false, error: 'Invalid student ID' });
      return;
    }

    // Verify active guardian link
    const link = await GuardianLink.findOne({
      parentId,
      studentId,
      status: 'active',
    });
    if (!link) {
      res.status(403).json({
        success: false,
        error: 'You are not linked to this student',
      });
      return;
    }

    const invoices = await RentInvoice.find({ studentId })
      .populate('hostelId', 'name addressText cityArea')
      .sort({ month: -1 })
      .lean();

    const withPayments = await attachPayments(invoices);

    res.json({ success: true, data: withPayments });
  } catch (err: any) {
    console.error('getLinkedStudentInvoices error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/rent/pay-as-parent ───────────────────────────────────

export const parentPay = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { invoiceId, amount, method } = req.body;

    if (!invoiceId || !isObjectId(invoiceId)) {
      res.status(400).json({ success: false, error: 'Valid invoiceId is required' });
      return;
    }
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      res.status(400).json({ success: false, error: 'Amount must be a positive number' });
      return;
    }
    if (!['card', 'bank', 'cash'].includes(method)) {
      res.status(400).json({ success: false, error: 'Method must be card, bank, or cash' });
      return;
    }

    const invoice = await RentInvoice.findById(invoiceId);
    if (!invoice) {
      res.status(404).json({ success: false, error: 'Invoice not found' });
      return;
    }
    if (invoice.status === 'paid') {
      res.status(400).json({ success: false, error: 'Invoice is already fully paid' });
      return;
    }

    // Verify active guardian link to this student
    const link = await GuardianLink.findOne({
      parentId,
      studentId: invoice.studentId,
      status: 'active',
    });
    if (!link) {
      res.status(403).json({
        success: false,
        error: 'You are not linked to this student',
      });
      return;
    }

    const payment = await RentPayment.create({
      invoiceId,
      studentId: invoice.studentId,
      hostelId: invoice.hostelId,
      paidByRole: 'parent',
      paidById: parentId,
      amount,
      method,
      status: 'success',
    });

    await refreshInvoiceStatus(invoiceId);

    const updated = await RentInvoice.findById(invoiceId).lean();

    res.status(201).json({
      success: true,
      message: 'Payment recorded on behalf of student',
      data: { payment, invoice: updated },
    });
  } catch (err: any) {
    console.error('parentPay error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── GET /api/rent/hostel/:hostelId ─────────────────────────────────

export const getHostelInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { hostelId } = req.params;

    if (!isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Invalid hostel ID' });
      return;
    }

    // Verify ownership
    const hostel = await Hostel.findById(hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    const { month, status } = req.query;
    const filter: any = { hostelId };
    if (month && typeof month === 'string') filter.month = month;
    if (status && typeof status === 'string') filter.status = status;

    const invoices = await RentInvoice.find(filter)
      .populate('studentId', 'fullName email phone')
      .sort({ month: -1, createdAt: -1 })
      .lean();

    const withPayments = await attachPayments(invoices);

    res.json({ success: true, data: withPayments });
  } catch (err: any) {
    console.error('getHostelInvoices error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/rent/record-offline ──────────────────────────────────

export const recordOfflinePayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { invoiceId, amount, method, note } = req.body;

    if (!invoiceId || !isObjectId(invoiceId)) {
      res.status(400).json({ success: false, error: 'Valid invoiceId is required' });
      return;
    }
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      res.status(400).json({ success: false, error: 'Amount must be a positive number' });
      return;
    }

    const invoice = await RentInvoice.findById(invoiceId);
    if (!invoice) {
      res.status(404).json({ success: false, error: 'Invoice not found' });
      return;
    }

    // Manager must own the hostel this invoice belongs to
    const hostel = await Hostel.findById(invoice.hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    if (invoice.status === 'paid') {
      res.status(400).json({ success: false, error: 'Invoice is already fully paid' });
      return;
    }

    const payment = await RentPayment.create({
      invoiceId,
      studentId: invoice.studentId,
      hostelId: invoice.hostelId,
      paidByRole: 'student', // cash collected from student in person
      paidById: invoice.studentId,
      amount,
      method: method || 'cash',
      status: 'success',
      receiptUrl: note ? undefined : undefined,
      recordedByManagerId: managerId,
    });

    await refreshInvoiceStatus(invoiceId);

    const updated = await RentInvoice.findById(invoiceId).lean();

    res.status(201).json({
      success: true,
      message: 'Offline payment recorded',
      data: { payment, invoice: updated },
    });
  } catch (err: any) {
    console.error('recordOfflinePayment error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
