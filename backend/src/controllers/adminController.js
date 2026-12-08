import { User } from '../models/User.js';
import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Claim } from '../models/Claim.js';
import { Verification } from '../models/Verification.js';
import { ModerationReport } from '../models/ModerationReport.js';
import { Notification } from '../models/Notification.js';
import { isValidObjectId } from '../middleware/validate.js';
import { serializeLostItem, serializePublicFoundItem, serializeUser } from '../utils/serializer.js';

export async function getAdminAnalytics(_req, res, next) {
  try {
    const [
      totalUsers,
      suspendedUsers,
      totalLost,
      totalFound,
      returnedFound,
      openReports,
      totalClaims,
      totalVerifications,
      verifiedCount,
      foundByCategory,
      lostByCategory,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isSuspended: true }),
      LostItem.countDocuments({ isRemoved: false }),
      FoundItem.countDocuments({ isRemoved: false }),
      FoundItem.countDocuments({ isRemoved: false, status: 'Returned' }),
      ModerationReport.countDocuments({ status: 'open' }),
      Claim.countDocuments(),
      Verification.countDocuments(),
      Verification.countDocuments({ status: 'verified' }),
      FoundItem.aggregate([
        { $match: { isRemoved: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      LostItem.aggregate([
        { $match: { isRemoved: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return res.json({
      analytics: {
        totalUsers,
        suspendedUsers,
        totalLost,
        totalFound,
        returnedFound,
        returnRate: totalFound > 0 ? Math.round((returnedFound / totalFound) * 100) : 0,
        openReports,
        totalClaims,
        totalVerifications,
        verifiedCount,
        foundByCategory,
        lostByCategory,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({ users: users.map(serializeUser) });
  } catch (err) {
    return next(err);
  }
}

export async function toggleSuspendUser(req, res, next) {
  try {
    const { id } = req.params;
    const { suspend, reason = '' } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    if (String(id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Administrators cannot suspend themselves.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.isSuspended = Boolean(suspend);
    user.suspensionReason = user.isSuspended ? String(reason || 'Policy violation').trim() : '';
    await user.save();

    return res.json({
      message: user.isSuspended ? 'User suspended.' : 'User unsuspended.',
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllReportsAndItems(_req, res, next) {
  try {
    const [lostItems, foundItems, moderationReports, claims] = await Promise.all([
      LostItem.find().populate('reporter', 'name email department').sort({ createdAt: -1 }),
      FoundItem.find().populate('finder', 'name email department').sort({ createdAt: -1 }),
      ModerationReport.find()
        .populate('reporter', 'name email')
        .populate('reportedUser', 'name email isSuspended')
        .sort({ createdAt: -1 }),
      Claim.find()
        .populate('foundItem', 'itemName category status')
        .populate('claimant', 'name email')
        .populate('finder', 'name email')
        .sort({ createdAt: -1 }),
    ]);

    return res.json({
      lostItems: lostItems.map((i) => ({
        ...serializeLostItem(i, { includeContact: true }),
        isRemoved: Boolean(i.isRemoved),
        flagReason: i.flagReason || '',
      })),
      foundItems: foundItems.map((i) => ({
        ...serializePublicFoundItem(i),
        finderInfo:
          i.finder && typeof i.finder === 'object'
            ? { id: String(i.finder._id), name: i.finder.name, email: i.finder.email }
            : null,
        isRemoved: Boolean(i.isRemoved),
        flagReason: i.flagReason || '',
      })),
      moderationReports,
      claims,
    });
  } catch (err) {
    return next(err);
  }
}

export async function moderateItem(req, res, next) {
  try {
    const { type, id } = req.params;
    const { action, reason = '' } = req.body; // action: 'remove' | 'restore' | 'unflag'

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid item ID.' });
    }

    const Model = type === 'lost' ? LostItem : type === 'found' ? FoundItem : null;
    if (!Model) {
      return res.status(400).json({ message: 'Type must be lost or found.' });
    }

    const item = await Model.findById(id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found.' });
    }

    if (action === 'remove') {
      item.isRemoved = true;
      item.status = 'Closed';
      item.flagReason = String(reason || item.flagReason || 'Removed by administrator').trim();
      const ownerId = type === 'lost' ? item.reporter : item.finder;
      await Notification.create({
        user: ownerId,
        type: 'moderation',
        title: 'Listing removed by administrator',
        message: `Your listing "${item.itemName}" was removed: ${item.flagReason}`,
        link: '/dashboard',
      });
    } else if (action === 'restore') {
      item.isRemoved = false;
      item.isFlagged = false;
      item.flagReason = '';
      if (item.status === 'Closed') {
        item.status = type === 'lost' ? 'Lost' : 'Found';
      }
    } else if (action === 'unflag') {
      item.isFlagged = false;
      item.flagReason = '';
    } else {
      return res.status(400).json({ message: 'Invalid moderation action.' });
    }

    await item.save();
    return res.json({ message: `Item ${action} action completed.` });
  } catch (err) {
    return next(err);
  }
}

export async function resolveModerationReport(req, res, next) {
  try {
    const { id } = req.params;
    const { status = 'reviewed', resolutionNote = '' } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await ModerationReport.findById(id);
    if (!report) {
      return res.status(404).json({ message: 'Moderation report not found.' });
    }

    report.status = ['open', 'reviewed', 'dismissed', 'action_taken'].includes(status)
      ? status
      : 'reviewed';
    report.reviewedBy = req.user._id;
    report.resolutionNote = String(resolutionNote).trim();
    await report.save();

    return res.json({ message: 'Report updated.', report });
  } catch (err) {
    return next(err);
  }
}
