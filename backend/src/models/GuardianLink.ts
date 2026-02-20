import mongoose, { Schema, Document, Types } from 'mongoose';

export type GuardianLinkStatus = 'pending' | 'active' | 'revoked';

export interface IGuardianLink {
  studentId: Types.ObjectId;
  parentId: Types.ObjectId;
  status: GuardianLinkStatus;
}

export type GuardianLinkDocument = IGuardianLink & Document;

const guardianLinkSchema = new Schema<GuardianLinkDocument>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student ID is required'],
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Parent ID is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'revoked'],
      default: 'active',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Unique compound: one link per student–parent pair
guardianLinkSchema.index({ studentId: 1, parentId: 1 }, { unique: true });

const GuardianLink = mongoose.model<GuardianLinkDocument>(
  'GuardianLink',
  guardianLinkSchema
);

export default GuardianLink;
