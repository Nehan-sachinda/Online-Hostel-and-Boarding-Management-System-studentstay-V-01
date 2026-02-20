import { Schema, model, Types, Document } from 'mongoose';

export interface ICategoryRatings {
  cleanliness: number;
  security: number;
  facilities: number;
  management: number;
}

export interface IReview extends Document {
  hostelId: Types.ObjectId;
  studentId: Types.ObjectId;
  bookingId?: Types.ObjectId;
  overallRating: number;
  categoryRatings: ICategoryRatings;
  comment: string;
  isPublic: boolean;
  moderationStatus: 'approved' | 'pending' | 'hidden';
  managerResponse?: string;
}

const categoryRatingsSchema = new Schema<ICategoryRatings>(
  {
    cleanliness: { type: Number, required: true, min: 1, max: 5 },
    security: { type: Number, required: true, min: 1, max: 5 },
    facilities: { type: Number, required: true, min: 1, max: 5 },
    management: { type: Number, required: true, min: 1, max: 5 },
  },
  { _id: false }
);

const reviewSchema = new Schema<IReview>(
  {
    hostelId: {
      type: Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
    },
    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    categoryRatings: {
      type: categoryRatingsSchema,
      required: true,
    },
    comment: {
      type: String,
      required: true,
      minlength: 20,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending', 'hidden'],
      default: 'approved',
    },
    managerResponse: String,
  },
  { timestamps: true }
);

reviewSchema.index({ hostelId: 1, studentId: 1 }, { unique: true });
reviewSchema.index({ hostelId: 1, moderationStatus: 1, createdAt: -1 });

const Review = model<IReview>('Review', reviewSchema);
export default Review;
