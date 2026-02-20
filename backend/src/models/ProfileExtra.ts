import { Schema, model, Types, Document } from 'mongoose';

export interface IProfileExtra extends Document {
  userId: Types.ObjectId;
  university?: string;
  avatarUrl?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  emergencyContact?: string;
  idProofType?: string;
  idProofNumber?: string;
  businessName?: string;
  businessRegistrationNumber?: string;
  preferences?: Record<string, any>;
}

const profileExtraSchema = new Schema<IProfileExtra>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    university: String,
    avatarUrl: String,
    address: String,
    city: String,
    state: String,
    pincode: String,
    dateOfBirth: String,
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    emergencyContact: String,
    idProofType: String,
    idProofNumber: String,
    businessName: String,
    businessRegistrationNumber: String,
    preferences: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

profileExtraSchema.index({ userId: 1 });

const ProfileExtra = model<IProfileExtra>('ProfileExtra', profileExtraSchema);
export default ProfileExtra;
