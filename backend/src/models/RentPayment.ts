import { Schema, model, Types, Document } from 'mongoose';

export interface IRentPayment extends Document {
  invoiceId: Types.ObjectId;
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  paidByRole: 'student' | 'parent';
  paidById: Types.ObjectId;
  amount: number;
  method: 'card' | 'bank' | 'cash';
  status: 'pending' | 'success' | 'failed';
  receiptUrl?: string;
  recordedByManagerId?: Types.ObjectId;
  createdAt: Date;
}

const rentPaymentSchema = new Schema<IRentPayment>(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'RentInvoice',
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostelId: {
      type: Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
    },
    paidByRole: {
      type: String,
      enum: ['student', 'parent'],
      required: true,
    },
    paidById: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Amount cannot be negative'],
    },
    method: {
      type: String,
      enum: ['card', 'bank', 'cash'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed'],
      default: 'success',
    },
    receiptUrl: String,
    recordedByManagerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true },
);

rentPaymentSchema.index({ invoiceId: 1 });
rentPaymentSchema.index({ studentId: 1 });
rentPaymentSchema.index({ hostelId: 1 });

const RentPayment = model<IRentPayment>('RentPayment', rentPaymentSchema);
export default RentPayment;
