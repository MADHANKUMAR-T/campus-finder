import mongoose from 'mongoose';
import { ITEM_STATUSES } from '../config/constants.js';

const claimSchema = new mongoose.Schema(
  {
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: true,
      index: true,
    },
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostItem',
      default: null,
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    finder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    verification: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Verification',
      required: true,
    },
    status: {
      type: String,
      enum: [...ITEM_STATUSES, 'Rejected'],
      default: 'Claimed',
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    pickupNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    confirmedByFinder: {
      type: Boolean,
      default: false,
    },
    confirmedByClaimant: {
      type: Boolean,
      default: false,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

claimSchema.index({ foundItem: 1, claimant: 1 });
claimSchema.index({ createdAt: -1 });

export const Claim = mongoose.model('Claim', claimSchema);
