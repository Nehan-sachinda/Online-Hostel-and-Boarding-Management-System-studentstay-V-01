import { Schema, model, Types, Document } from 'mongoose';

export interface IEntryExitLog extends Document {
  studentId: Types.ObjectId;
  hostelId: Types.ObjectId;
  type: 'entry' | 'exit';
  loggedAt: Date;
  method: 'manual' | 'qr' | 'id_punch';
  note?: string;
  notificationSent: boolean;
}

const entryExitLogSchema = new Schema<IEntryExitLog>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
    },
    hostelId: {
      type: Schema.Types.ObjectId,
      ref: 'Hostel',
      required: [true, 'Hostel ID is required'],
    },
    type: {
      type: String,
      enum: ['entry', 'exit'],
      required: [true, 'Log type is required'],
    },
    loggedAt: {
      type: Date,
      default: Date.now,
    },
    method: {
      type: String,
      enum: ['manual', 'qr', 'id_punch'],
      default: 'manual',
    },
    note: {
      type: String,
      trim: true,
    },
    notificationSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

entryExitLogSchema.index({ studentId: 1, loggedAt: -1 });
entryExitLogSchema.index({ hostelId: 1, loggedAt: -1 });
entryExitLogSchema.index({ type: 1 });

const EntryExitLog = model<IEntryExitLog>('EntryExitLog', entryExitLogSchema);
export default EntryExitLog;
