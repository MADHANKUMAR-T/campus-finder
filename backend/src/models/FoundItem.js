import mongoose from 'mongoose';
import { ITEM_CATEGORIES, ITEM_STATUSES } from '../config/constants.js';

const verificationQuestionSchema = new mongoose.Schema(
  {
    prompt: {
      type: String,
      required: [true, 'Verification question is required'],
      trim: true,
      minlength: 5,
      maxlength: 220,
    },
    answerHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  { _id: true }
);

const foundItemSchema = new mongoose.Schema(
  {
    finder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      enum: ITEM_CATEGORIES,
      index: true,
    },
    publicDescription: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
      minlength: 10,
      maxlength: 1500,
    },
    // Private identifying details revealed ONLY after server-side verification
    additionalDetails: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
      select: false,
    },
    approximateLocation: {
      type: String,
      required: [true, 'Location found is required'],
      trim: true,
      maxlength: 120,
      index: true,
    },
    exactLocation: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
      select: false,
    },
    dateFound: {
      type: Date,
      required: [true, 'Date found is required'],
      index: true,
    },
    publicImages: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
        },
      ],
      default: [],
    },
    privateImages: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
        },
      ],
      default: [],
      select: false,
    },
    // Finder contact details: NEVER included in public queries or public DTOs
    finderName: {
      type: String,
      required: [true, 'Finder name is required'],
      trim: true,
      maxlength: 80,
      select: false,
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone number is required'],
      trim: true,
      maxlength: 25,
      select: false,
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
      maxlength: 120,
      select: false,
    },
    verificationQuestions: {
      type: [verificationQuestionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: 'Exactly three verification questions are required',
      },
      required: true,
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'Found',
      index: true,
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
    isFlagged: {
      type: Boolean,
      default: false,
      index: true,
    },
    flagReason: {
      type: String,
      default: '',
    },
    isRemoved: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

foundItemSchema.index({ itemName: 'text', publicDescription: 'text', approximateLocation: 'text' });
foundItemSchema.index({ createdAt: -1 });

export const FoundItem = mongoose.model('FoundItem', foundItemSchema);
