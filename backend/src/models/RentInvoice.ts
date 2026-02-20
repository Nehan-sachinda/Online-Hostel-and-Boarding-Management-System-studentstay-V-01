import { Schema, model, Types, Document } from 'mongoose';

export interface IRentInvoice extends Document {
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  month: string; // 'YYYY-MM'
  amountDue: number;
  dueDate: Date;
  status: 'due' | 'partial' | 'paid' | 'overdue';
}

const rentInvoiceSchema = new Schema<IRentInvoice>(
  {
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
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'],
    },
    amountDue: {
      type: Number,
      required: true,
      min: [0, 'Amount cannot be negative'],
    },
    dueDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['due', 'partial', 'paid', 'overdue'],
      default: 'due',
    },
  },
  { timestamps: true },
);

rentInvoiceSchema.index({ studentId: 1, hostelId: 1, month: 1 }, { unique: true });
rentInvoiceSchema.index({ hostelId: 1, month: 1 });
rentInvoiceSchema.index({ status: 1 });

const RentInvoice = model<IRentInvoice>('RentInvoice', rentInvoiceSchema);
export default RentInvoice;
