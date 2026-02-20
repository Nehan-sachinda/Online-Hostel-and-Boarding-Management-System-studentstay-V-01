import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

// ─── Types / Interfaces ─────────────────────────────────────────────

export type UserRole = 'student' | 'parent' | 'manager' | 'admin';
export type UserStatus = 'active' | 'suspended';

/** Fields that exist on every User document. */
export interface IUser {
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

/** Instance methods added to every User document. */
export interface IUserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

/** The Mongoose model type (includes the static helpers). */
export interface IUserModel extends Model<IUser, {}, IUserMethods> {
  hashPassword(plain: string): Promise<string>;
}

/** Fully‑hydrated document = data + methods + Mongoose internals. */
export type UserDocument = Document<mongoose.Types.ObjectId, {}, IUser> &
  IUser &
  IUserMethods;

// ─── Schema ──────────────────────────────────────────────────────────

const SALT_ROUNDS = 12;

const userSchema = new Schema<IUser, IUserModel, IUserMethods>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      trim: true,
      default: undefined,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false, // never returned by default
    },
    role: {
      type: String,
      enum: ['student', 'parent', 'manager', 'admin'],
      default: 'student',
      required: [true, 'Role is required'],
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
  },
  {
    timestamps: true, // adds createdAt & updatedAt automatically
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────

userSchema.index({ email: 1 });

// ─── Static method: hash a plain-text password ──────────────────────

userSchema.statics.hashPassword = async function (
  plain: string
): Promise<string> {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(plain, salt);
};

// ─── Instance method: compare candidate against stored hash ─────────

userSchema.methods.comparePassword = async function (
  this: UserDocument,
  candidate: string
): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

// ─── Model ───────────────────────────────────────────────────────────

const User = mongoose.model<IUser, IUserModel>('User', userSchema);

export default User;
