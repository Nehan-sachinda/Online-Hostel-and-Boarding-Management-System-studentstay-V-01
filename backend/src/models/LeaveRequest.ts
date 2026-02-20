import { Schema, model, Types, Document } from 'mongoose';

export interface ILeaveRequest extends Document {
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  fromDate: Date;
  toDate: Date;
  reason: string;
  status: 'pending_parent' | 'pending_manager' | 'approved' | 'rejected';
  parentDecision?: 'approved' | 'rejected';
  parentDecidedAt?: Date;
  managerDecision?: 'approved' | 'rejected';
  managerDecidedAt?: Date;
  rejectionReason?: string;
}

const leaveRequestSchema = new Schema<ILeaveRequest>(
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
    fromDate: {
      type: Date,
      required: [true, 'From date is required'],
    },
    toDate: {
      type: Date,
      required: [true, 'To date is required'],
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending_parent', 'pending_manager', 'approved', 'rejected'],
      default: 'pending_parent',
    },
    parentDecision: {
      type: String,
      enum: ['approved', 'rejected'],
    },
    parentDecidedAt: Date,
    managerDecision: {
      type: String,
      enum: ['approved', 'rejected'],
    },
    managerDecidedAt: Date,
    rejectionReason: { type: String, trim: true },
  },
  { timestamps: true },
);

leaveRequestSchema.index({ hostelId: 1 });
leaveRequestSchema.index({ studentId: 1 });
leaveRequestSchema.index({ status: 1 });
leaveRequestSchema.index({ fromDate: 1 });

const LeaveRequest = model<ILeaveRequest>('LeaveRequest', leaveRequestSchema);
export default LeaveRequest;
