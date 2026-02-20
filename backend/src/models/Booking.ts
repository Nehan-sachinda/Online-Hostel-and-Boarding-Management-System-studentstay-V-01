import { Schema, model, Types, Document } from 'mongoose';

export interface IBooking extends Document {
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  roomId: Types.ObjectId;
  status: 'requested' | 'approved' | 'rejected' | 'checked_in' | 'checked_out' | 'cancelled';
  requestedAt: Date;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  rejectionReason?: string;
  checkInAt?: Date;
  checkOutAt?: Date;
}

const bookingSchema = new Schema<IBooking>(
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
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'checked_in', 'checked_out', 'cancelled'],
      default: 'requested',
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: Date,
    rejectionReason: String,
    checkInAt: Date,
    checkOutAt: Date,
  },
  { timestamps: true }
);

bookingSchema.index({ studentId: 1 });
bookingSchema.index({ hostelId: 1 });
bookingSchema.index({ roomId: 1 });
bookingSchema.index({ status: 1 });

const Booking = model<IBooking>('Booking', bookingSchema);
export default Booking;
