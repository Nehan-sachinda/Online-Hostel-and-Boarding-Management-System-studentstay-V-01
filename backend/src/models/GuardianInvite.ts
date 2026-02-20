import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IGuardianInvite {
  studentId: Types.ObjectId;
  parentEmail: string;
  token: string;
  expiresAt: Date;
  usedAt?: Date;
}

export type GuardianInviteDocument = IGuardianInvite & Document;

const guardianInviteSchema = new Schema<GuardianInviteDocument>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
    },
    parentEmail: {
      type: String,
      required: [true, 'Parent email is required'],
      lowercase: true,
      trim: true,
    },
    token: {
      type: String,
      required: [true, 'Token is required'],
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Indexes
guardianInviteSchema.index({ parentEmail: 1 });

// Partial unique: one active (unused) invite per student–parent pair
guardianInviteSchema.index(
  { studentId: 1, parentEmail: 1 },
  {
    unique: true,
    partialFilterExpression: { usedAt: null },
  }
);

const GuardianInvite = mongoose.model<GuardianInviteDocument>(
  'GuardianInvite',
  guardianInviteSchema
);

export default GuardianInvite;
