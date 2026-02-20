import mongoose, { Schema, Document, Types } from 'mongoose';

// ─── Types ───────────────────────────────────────────────────────────

export type HostelGender = 'male' | 'female' | 'mixed';
export type HostelStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'suspended';

export interface IHostelImage {
  url: string;
  key?: string;
}

export interface IHostel {
  name: string;
  description?: string;
  addressText: string;
  cityArea: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  genderType: HostelGender;
  amenities: string[];
  images: IHostelImage[];
  managerId: Types.ObjectId;
  status: HostelStatus;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type HostelDocument = IHostel & Document;

// ─── Schema ──────────────────────────────────────────────────────────

const hostelSchema = new Schema<HostelDocument>(
  {
    name: {
      type: String,
      required: [true, 'Hostel name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    addressText: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    cityArea: {
      type: String,
      required: [true, 'City / area is required'],
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: [0, 0],
      },
    },
    genderType: {
      type: String,
      enum: ['male', 'female', 'mixed'],
      default: 'mixed',
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [
        {
          url: { type: String, required: true },
          key: { type: String },
        },
      ],
      default: [],
    },
    managerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Manager ID is required'],
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'published', 'rejected', 'suspended'],
      default: 'draft',
    },
    rejectionReason: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: true }
);

// ─── Indexes ─────────────────────────────────────────────────────────

hostelSchema.index({ location: '2dsphere' });
hostelSchema.index({ managerId: 1 });
hostelSchema.index({ status: 1 });
hostelSchema.index({ cityArea: 1 });

// ─── Model ───────────────────────────────────────────────────────────

const Hostel = mongoose.model<HostelDocument>('Hostel', hostelSchema);

export default Hostel;
