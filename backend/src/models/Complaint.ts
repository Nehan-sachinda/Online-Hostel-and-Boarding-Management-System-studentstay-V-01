import { Schema, model, Types, Document } from 'mongoose';

export interface IComplaint extends Document {
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  roomId?: Types.ObjectId;
  category: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'submitted' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  managerNotes?: string;
  resolvedAt?: Date;
}

const complaintSchema = new Schema<IComplaint>(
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
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['submitted', 'in_progress', 'resolved', 'closed'],
      default: 'submitted',
    },
    assignedTo: { type: String, trim: true },
    managerNotes: { type: String, trim: true },
    resolvedAt: Date,
  },
  { timestamps: true },
);

complaintSchema.index({ hostelId: 1 });
complaintSchema.index({ studentId: 1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ createdAt: -1 });

const Complaint = model<IComplaint>('Complaint', complaintSchema);
export default Complaint;
