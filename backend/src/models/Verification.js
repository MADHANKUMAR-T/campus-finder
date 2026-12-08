import mongoose from 'mongoose';

const attemptLogSchema = new mongoose.Schema(
  {
    attemptedAt: { type: Date, default: Date.now },
    success: { type: Boolean, required: true },
    ipAddress: { type: String, default: '' },
  },
  { _id: false }
);

const verificationSchema = new mongoose.Schema(
  {
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    attemptCount: {
      type: Number,
      default: 0,
    },
    failedAttempts: {
      type: Number,
      default: 0,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'locked'],
      default: 'pending',
      index: true,
    },
    // Short-lived server-issued grant token hash (proves server-side verification)
    accessGrantTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    accessGrantExpiresAt: {
      type: Date,
      default: null,
    },
    history: {
      type: [attemptLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

verificationSchema.index({ foundItem: 1, user: 1 }, { unique: true });

export const Verification = mongoose.model('Verification', verificationSchema);
