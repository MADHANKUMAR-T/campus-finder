import { FoundItem } from '../models/FoundItem.js';
import { Verification } from '../models/Verification.js';
import { Claim } from '../models/Claim.js';
import { ModerationReport } from '../models/ModerationReport.js';
import { Notification } from '../models/Notification.js';
import { ITEM_CATEGORIES, ITEM_STATUSES } from '../config/constants.js';
import { storeImageBuffer } from '../config/cloudinary.js';
import { validateUploadedBuffers } from '../middleware/upload.js';
import { isValidObjectId, parseJsonField } from '../middleware/validate.js';
import { hashVerificationAnswer } from '../utils/crypto.js';
import { serializePublicFoundItem, serializeRevealedFoundItem } from '../utils/serializer.js';

export async function createFoundItem(req, res, next) {
  try {
    const {
      itemName,
      category,
      publicDescription,
      additionalDetails = '',
      approximateLocation,
      exactLocation = '',
      dateFound,
      finderName,
      contactPhone,
      contactEmail,
    } = req.body;

    const rawQuestions = parseJsonField(req.body.verificationQuestions, []);

    if (!itemName || itemName.trim().length < 2) {
      return res.status(400).json({ message: 'Item name is required.' });
    }
    if (!ITEM_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Please select a valid category.' });
    }
    if (!publicDescription || publicDescription.trim().length < 10) {
      return res.status(400).json({ message: 'Item description must be at least 10 characters.' });
    }
    if (!approximateLocation || !dateFound) {
      return res.status(400).json({ message: 'Location found and date found are required.' });
    }
    if (!finderName || !contactPhone || !contactEmail) {
      return res
        .status(400)
        .json({ message: 'Finder name, contact phone, and contact email are required.' });
    }
    if (!Array.isArray(rawQuestions) || rawQuestions.length !== 3) {
      return res
        .status(400)
        .json({ message: 'Exactly three verification questions and answers are required.' });
    }

    for (let i = 0; i < 3; i += 1) {
      const q = rawQuestions[i];
      if (!q || !q.prompt || q.prompt.trim().length < 5 || !q.answer || !q.answer.trim()) {
        return res.status(400).json({
          message: `Verification question ${i + 1} must include both a question (min 5 chars) and an answer.`,
        });
      }
    }

    const publicFiles = req.files?.publicImages || [];
    const privateFiles = req.files?.privateImages || [];
    const allFiles = [...publicFiles, ...privateFiles];
    if (allFiles.length > 0) {
      validateUploadedBuffers(allFiles);
    }

    const publicImages = [];
    for (const file of publicFiles) {
      const stored = await storeImageBuffer(file, 'campus-finder/found-public');
      publicImages.push({ url: stored.url, publicId: stored.publicId });
    }

    const privateImages = [];
    for (const file of privateFiles) {
      const stored = await storeImageBuffer(file, 'campus-finder/found-private');
      privateImages.push({ url: stored.url, publicId: stored.publicId });
    }

    // Create instance upfront so _id is fixed for domain-separated answer hashing
    const item = new FoundItem({
      finder: req.user._id,
      itemName: itemName.trim(),
      category,
      publicDescription: publicDescription.trim(),
      additionalDetails: String(additionalDetails || '').trim(),
      approximateLocation: approximateLocation.trim(),
      exactLocation: String(exactLocation || '').trim(),
      dateFound: new Date(dateFound),
      publicImages,
      privateImages,
      finderName: finderName.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim().toLowerCase(),
      status: 'Found',
      verificationQuestions: [],
    });

    item.verificationQuestions = rawQuestions.map((q, index) => ({
      prompt: q.prompt.trim(),
      answerHash: hashVerificationAnswer(item._id, index, q.answer),
    }));

    await item.save();

    return res.status(201).json({
      message: 'Found item uploaded with encrypted verification questions.',
      item: serializePublicFoundItem(item),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listFoundItems(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      location = '',
      dateFrom = '',
      dateTo = '',
      status = '',
      sort = 'newest',
      page = 1,
      limit = 9,
    } = req.query;

    const filter = { isRemoved: false };

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { itemName: regex },
        { publicDescription: regex },
        { approximateLocation: regex },
      ];
    }
    if (category && ITEM_CATEGORIES.includes(category)) {
      filter.category = category;
    }
    if (location.trim()) {
      filter.approximateLocation = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
    }
    if (status && ITEM_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (dateFrom || dateTo) {
      filter.dateFound = {};
      if (dateFrom) filter.dateFound.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.dateFound.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(30, Math.max(1, Number(limit) || 9));
    const sortObj = sort === 'oldest' ? { dateFound: 1, createdAt: 1 } : { createdAt: -1 };

    const [items, total] = await Promise.all([
      FoundItem.find(filter)
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      FoundItem.countDocuments(filter),
    ]);

    return res.json({
      items: items.map(serializePublicFoundItem),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getFoundItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    let isOwner = false;
    let hasVerifiedAccess = false;
    let existingClaim = null;

    if (req.user) {
      isOwner = String(item.finder) === String(req.user._id);
      const verification = await Verification.findOne({
        foundItem: item._id,
        user: req.user._id,
        status: 'verified',
        accessGrantExpiresAt: { $gt: new Date() },
      });
      hasVerifiedAccess = Boolean(verification);
      existingClaim = await Claim.findOne({
        foundItem: item._id,
        claimant: req.user._id,
      }).select('id status createdAt returnedAt');
    }

    // Public response NEVER exposes finder contact or private fields
    return res.json({
      item: serializePublicFoundItem(item),
      viewerContext: {
        isOwner,
        hasVerifiedAccess,
        existingClaim,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateFoundItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false }).select(
      '+finderName +contactPhone +contactEmail +additionalDetails +exactLocation +privateImages'
    );
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    const isOwner = String(item.finder) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to edit this item.' });
    }

    const {
      itemName,
      category,
      publicDescription,
      additionalDetails,
      approximateLocation,
      exactLocation,
      dateFound,
      status,
    } = req.body;

    if (itemName) item.itemName = itemName.trim();
    if (category && ITEM_CATEGORIES.includes(category)) item.category = category;
    if (publicDescription) item.publicDescription = publicDescription.trim();
    if (additionalDetails !== undefined) item.additionalDetails = String(additionalDetails).trim();
    if (approximateLocation) item.approximateLocation = approximateLocation.trim();
    if (exactLocation !== undefined) item.exactLocation = String(exactLocation).trim();
    if (dateFound) item.dateFound = new Date(dateFound);
    if (status && ITEM_STATUSES.includes(status)) {
      item.status = status;
      if (status === 'Returned' && !item.returnedAt) {
        item.returnedAt = new Date();
      }
    }

    await item.save();

    return res.json({
      message: 'Found item updated successfully.',
      item: serializeRevealedFoundItem(item),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateFoundItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }
    if (!ITEM_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    const isOwner = String(item.finder) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the finder or admin can update item status.' });
    }

    item.status = status;
    if (status === 'Returned') {
      item.returnedAt = new Date();
      await Claim.updateMany(
        { foundItem: item._id, status: { $in: ['Pending Verification', 'Claimed'] } },
        { status: 'Returned', confirmedByFinder: true, returnedAt: new Date() }
      );
    }

    await item.save();

    if (item.claimedBy) {
      await Notification.create({
        user: item.claimedBy,
        type: status === 'Returned' ? 'item_returned' : 'status_updated',
        title: `Item status updated: ${status}`,
        message: `"${item.itemName}" has been marked as ${status}.`,
        link: `/found-items/${item._id}`,
      });
    }

    return res.json({
      message: `Item status updated to ${status}.`,
      item: serializePublicFoundItem(item),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteFoundItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    const isOwner = String(item.finder) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to delete this listing.' });
    }

    await Promise.all([
      FoundItem.deleteOne({ _id: item._id }),
      Verification.deleteMany({ foundItem: item._id }),
      Claim.deleteMany({ foundItem: item._id }),
    ]);

    return res.json({ message: 'Found item deleted.' });
  } catch (err) {
    return next(err);
  }
}

export async function flagFoundItem(req, res, next) {
  try {
    const { id } = req.params;
    const { reason = 'Suspicious or inappropriate listing', details = '' } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }
    const item = await FoundItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    item.isFlagged = true;
    item.flagReason = String(reason).trim();
    await item.save();

    await ModerationReport.create({
      reporter: req.user._id,
      targetType: 'FoundItem',
      targetId: item._id,
      reportedUser: item.finder,
      reason: String(reason).trim(),
      details: String(details).trim(),
    });

    return res.status(201).json({ message: 'Listing flagged for administrator review.' });
  } catch (err) {
    return next(err);
  }
}
