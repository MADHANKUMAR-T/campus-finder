import mongoose from 'mongoose';
import { ITEM_CATEGORIES, ITEM_STATUSES } from '../config/constants.js';

const lostItemSchema = new mongoose.Schema(
  {
    reporter: {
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
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 1500,
    },
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
        },
      ],
      default: [],
    },
    locationLost: {
      type: String,
      required: [true, 'Location lost is required'],
      trim: true,
      maxlength: 120,
      index: true,
    },
    dateLost: {
      type: Date,
      required: [true, 'Date lost is required'],
      index: true,
    },
    contactInfo: {
      phone: { type: String, trim: true, maxlength: 25, default: '' },
      email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
      preferredMethod: {
        type: String,
        enum: ['email', 'phone', 'both'],
        default: 'both',
      },
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'Lost',
      index: true,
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

lostItemSchema.index({ itemName: 'text', description: 'text', locationLost: 'text' });
lostItemSchema.index({ createdAt: -1 });

export const LostItem = mongoose.model('LostItem', lostItemSchema);
