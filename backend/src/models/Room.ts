import mongoose, { Schema, Document, Types } from 'mongoose';

// ─── Types ───────────────────────────────────────────────────────────

export type RoomType = 'single' | 'shared' | 'dorm';
export type RoomStatus = 'active' | 'maintenance';

export interface IRoom {
  hostelId: Types.ObjectId;
  roomNo: string;
  floor?: string;
  type: RoomType;
  capacity: number;
  priceMonthly: number;
  status: RoomStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type RoomDocument = IRoom & Document;

// ─── Schema ──────────────────────────────────────────────────────────

const roomSchema = new Schema<RoomDocument>(
  {
    hostelId: {
      type: Schema.Types.ObjectId,
      ref: 'Hostel',
      required: [true, 'Hostel ID is required'],
    },
    roomNo: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    floor: {
      type: String,
      trim: true,
      default: undefined,
    },
    type: {
      type: String,
      enum: ['single', 'shared', 'dorm'],
      default: 'shared',
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    priceMonthly: {
      type: Number,
      required: [true, 'Monthly price is required'],
      min: [0, 'Price cannot be negative'],
    },
    status: {
      type: String,
      enum: ['active', 'maintenance'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// ─── Indexes ─────────────────────────────────────────────────────────

roomSchema.index({ hostelId: 1, roomNo: 1 }, { unique: true });
roomSchema.index({ hostelId: 1, status: 1 });

// ─── Model ───────────────────────────────────────────────────────────

const Room = mongoose.model<RoomDocument>('Room', roomSchema);

export default Room;
