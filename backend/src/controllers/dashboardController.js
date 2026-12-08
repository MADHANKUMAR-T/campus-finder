import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Claim } from '../models/Claim.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { Verification } from '../models/Verification.js';
import { getDatabaseMode } from '../config/db.js';
import { isCloudinaryConfigured, isSmtpConfigured } from '../config/env.js';
import { isValidObjectId } from '../middleware/validate.js';
import { serializeLostItem, serializePublicFoundItem } from '../utils/serializer.js';

export async function getPublicStats(_req, res, next) {
  try {
    const [lostItemsReported, foundItemsUploaded, itemsReturned, activeCampusUsers] =
      await Promise.all([
        LostItem.countDocuments({ isRemoved: false }),
        FoundItem.countDocuments({ isRemoved: false }),
        FoundItem.countDocuments({ isRemoved: false, status: 'Returned' }),
        User.countDocuments({ isSuspended: false }),
      ]);

    return res.json({
      stats: {
        lostItemsReported,
        foundItemsUploaded,
        itemsReturned,
        activeCampusUsers,
      },
      systemStatus: {
        databaseMode: getDatabaseMode(),
        storageMode: isCloudinaryConfigured ? 'cloudinary' : 'local-dev-uploads',
        emailMode: isSmtpConfigured ? 'smtp' : 'dev-console-fallback',
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getUserDashboard(req, res, next) {
  try {
    const userId = req.user._id;

    const [
      myLostItems,
      myFoundItems,
      myClaims,
      receivedClaims,
      notifications,
      verifications,
    ] = await Promise.all([
      LostItem.find({ reporter: userId, isRemoved: false })
        .populate('reporter', 'name department')
        .sort({ createdAt: -1 }),
      FoundItem.find({ finder: userId, isRemoved: false }).sort({ createdAt: -1 }),
      Claim.find({ claimant: userId })
        .populate('foundItem', 'itemName category approximateLocation dateFound status publicImages')
        .populate('finder', 'name department')
        .sort({ createdAt: -1 }),
      Claim.find({ finder: userId })
        .populate('foundItem', 'itemName category approximateLocation dateFound status publicImages')
        .populate('claimant', 'name email department phone')
        .sort({ createdAt: -1 }),
      Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(25),
      Verification.find({ user: userId })
        .populate('foundItem', 'itemName category approximateLocation status')
        .sort({ updatedAt: -1 })
        .limit(10),
    ]);

    const itemsReturned =
      myFoundItems.filter((i) => i.status === 'Returned').length +
      myClaims.filter((c) => c.status === 'Returned').length;

    const pendingClaims =
      receivedClaims.filter((c) => ['Pending Verification', 'Claimed'].includes(c.status)).length +
      myClaims.filter((c) => ['Pending Verification', 'Claimed'].includes(c.status)).length;

    return res.json({
      summary: {
        lostReported: myLostItems.length,
        foundUploaded: myFoundItems.length,
        itemsReturned,
        pendingClaims,
        unreadNotifications: notifications.filter((n) => !n.isRead).length,
      },
      myLostItems: myLostItems.map((item) => serializeLostItem(item, { includeContact: true })),
      myFoundItems: myFoundItems.map(serializePublicFoundItem),
      myClaims,
      receivedClaims,
      notifications,
      recentActivity: verifications,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }
    const notif = await Notification.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found.' });
    }
    return res.json({ notification: notif });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}
