import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Notification } from '../models/Notification.js';
import { ModerationReport } from '../models/ModerationReport.js';
import { ITEM_CATEGORIES, ITEM_STATUSES } from '../config/constants.js';
import { storeImageBuffer } from '../config/cloudinary.js';
import { validateUploadedBuffers } from '../middleware/upload.js';
import { isValidObjectId, parseJsonField } from '../middleware/validate.js';
import { findMatchesForLostItem } from '../utils/matching.js';
import { serializeLostItem } from '../utils/serializer.js';

export async function createLostItem(req, res, next) {
  try {
    const { itemName, category, description, locationLost, dateLost } = req.body;
    const contactInfoRaw = parseJsonField(req.body.contactInfo, null) || {
      phone: req.body.contactPhone || req.user.phone || '',
      email: req.body.contactEmail || req.user.email || '',
      preferredMethod: req.body.preferredMethod || 'both',
    };

    if (!itemName || itemName.trim().length < 2) {
      return res.status(400).json({ message: 'Item name is required.' });
    }
    if (!ITEM_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Please choose a valid item category.' });
    }
    if (!description || description.trim().length < 10) {
      return res.status(400).json({ message: 'Description must be at least 10 characters.' });
    }
    if (!locationLost || !dateLost) {
      return res.status(400).json({ message: 'Location lost and date lost are required.' });
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length > 0) {
      validateUploadedBuffers(files);
    }

    const uploadedImages = [];
    for (const file of files) {
      const stored = await storeImageBuffer(file, 'campus-finder/lost');
      uploadedImages.push({ url: stored.url, publicId: stored.publicId });
    }

    const lostItem = await LostItem.create({
      reporter: req.user._id,
      itemName: itemName.trim(),
      category,
      description: description.trim(),
      images: uploadedImages,
      locationLost: locationLost.trim(),
      dateLost: new Date(dateLost),
      contactInfo: {
        phone: String(contactInfoRaw.phone || '').trim(),
        email: String(contactInfoRaw.email || req.user.email).trim().toLowerCase(),
        preferredMethod: ['email', 'phone', 'both'].includes(contactInfoRaw.preferredMethod)
          ? contactInfoRaw.preferredMethod
          : 'both',
      },
      status: 'Lost',
    });

    // Run smart matching against active found items (public fields only)
    const candidateFoundItems = await FoundItem.find({
      isRemoved: false,
      status: { $in: ['Found', 'Pending Verification'] },
    }).lean();

    const matches = findMatchesForLostItem(lostItem, candidateFoundItems, 28, 5);

    if (matches.length > 0 && matches[0].score >= 45) {
      await Notification.create({
        user: req.user._id,
        type: 'match_found',
        title: 'Potential match found on campus!',
        message: `We found ${matches.length} found item(s) that may match your "${lostItem.itemName}". Answer the finder's verification questions to confirm.`,
        link: `/found-items/${matches[0].foundItem.id}`,
        metadata: { lostItemId: String(lostItem._id), topMatchId: matches[0].foundItem.id },
      });
    }

    await lostItem.populate('reporter', 'name department');

    return res.status(201).json({
      message: 'Lost item report submitted successfully.',
      item: serializeLostItem(lostItem, { includeContact: true }),
      matches,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listLostItems(req, res, next) {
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
      filter.$or = [{ itemName: regex }, { description: regex }, { locationLost: regex }];
    }
    if (category && ITEM_CATEGORIES.includes(category)) {
      filter.category = category;
    }
    if (location.trim()) {
      filter.locationLost = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
    }
    if (status && ITEM_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (dateFrom || dateTo) {
      filter.dateLost = {};
      if (dateFrom) filter.dateLost.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.dateLost.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(30, Math.max(1, Number(limit) || 9));
    const sortObj = sort === 'oldest' ? { dateLost: 1, createdAt: 1 } : { createdAt: -1 };

    const [items, total] = await Promise.all([
      LostItem.find(filter)
        .populate('reporter', 'name department')
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      LostItem.countDocuments(filter),
    ]);

    return res.json({
      items: items.map((item) => serializeLostItem(item, { includeContact: Boolean(req.user) })),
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

export async function getLostItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lost item ID.' });
    }

    const item = await LostItem.findOne({ _id: id, isRemoved: false }).populate(
      'reporter',
      'name department'
    );
    if (!item) {
      return res.status(404).json({ message: 'Lost item report not found.' });
    }

    const candidateFoundItems = await FoundItem.find({
      isRemoved: false,
      status: { $in: ['Found', 'Pending Verification'] },
    }).lean();
    const matches = findMatchesForLostItem(item, candidateFoundItems, 28, 4);

    return res.json({
      item: serializeLostItem(item, { includeContact: Boolean(req.user) }),
      matches,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateLostItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lost item ID.' });
    }

    const item = await LostItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found.' });
    }

    const isOwner = String(item.reporter) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to edit this report.' });
    }

    const { itemName, category, description, locationLost, dateLost, status } = req.body;
    if (itemName) item.itemName = itemName.trim();
    if (category && ITEM_CATEGORIES.includes(category)) item.category = category;
    if (description) item.description = description.trim();
    if (locationLost) item.locationLost = locationLost.trim();
    if (dateLost) item.dateLost = new Date(dateLost);
    if (status && ITEM_STATUSES.includes(status)) item.status = status;

    await item.save();
    await item.populate('reporter', 'name department');

    return res.json({
      message: 'Lost item report updated.',
      item: serializeLostItem(item, { includeContact: true }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateLostItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lost item ID.' });
    }
    if (!ITEM_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const item = await LostItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found.' });
    }

    const isOwner = String(item.reporter) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the report owner or admin can update status.' });
    }

    item.status = status;
    await item.save();
    await item.populate('reporter', 'name department');

    return res.json({
      message: `Status updated to ${status}.`,
      item: serializeLostItem(item, { includeContact: true }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteLostItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lost item ID.' });
    }

    const item = await LostItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found.' });
    }

    const isOwner = String(item.reporter) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to delete this report.' });
    }

    await LostItem.deleteOne({ _id: item._id });
    return res.json({ message: 'Lost item report deleted.' });
  } catch (err) {
    return next(err);
  }
}

export async function flagLostItem(req, res, next) {
  try {
    const { id } = req.params;
    const { reason = 'Suspicious or inaccurate listing', details = '' } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid lost item ID.' });
    }
    const item = await LostItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found.' });
    }

    item.isFlagged = true;
    item.flagReason = String(reason).trim();
    await item.save();

    await ModerationReport.create({
      reporter: req.user._id,
      targetType: 'LostItem',
      targetId: item._id,
      reportedUser: item.reporter,
      reason: String(reason).trim(),
      details: String(details).trim(),
    });

    return res.status(201).json({ message: 'Listing reported to campus administrators.' });
  } catch (err) {
    return next(err);
  }
}
