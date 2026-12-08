import { Claim } from '../models/Claim.js';
import { FoundItem } from '../models/FoundItem.js';
import { LostItem } from '../models/LostItem.js';
import { Verification } from '../models/Verification.js';
import { Notification } from '../models/Notification.js';
import { ITEM_STATUSES } from '../config/constants.js';
import { isValidObjectId } from '../middleware/validate.js';
import { hashToken, verifyVerificationGrantToken } from '../utils/crypto.js';

export async function createClaim(req, res, next) {
  try {
    const { foundItemId, lostItemId = null, message = '', pickupNote = '' } = req.body;

    if (!isValidObjectId(foundItemId)) {
      return res.status(400).json({ message: 'Valid found item ID is required.' });
    }

    const foundItem = await FoundItem.findOne({ _id: foundItemId, isRemoved: false });
    if (!foundItem) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    if (String(foundItem.finder) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot claim an item you uploaded.' });
    }

    if (['Returned', 'Closed'].includes(foundItem.status)) {
      return res.status(400).json({ message: `This item is already ${foundItem.status}.` });
    }

    const verification = await Verification.findOne({
      foundItem: foundItem._id,
      user: req.user._id,
      status: 'verified',
      accessGrantExpiresAt: { $gt: new Date() },
    }).select('+accessGrantTokenHash');

    if (!verification) {
      return res.status(403).json({
        message: 'You must pass ownership verification before submitting a claim.',
      });
    }

    const headerGrant = req.headers['x-verification-grant'];
    if (headerGrant) {
      try {
        const payload = verifyVerificationGrantToken(String(headerGrant));
        if (hashToken(payload.jti) !== verification.accessGrantTokenHash) {
          return res.status(403).json({ message: 'Verification grant mismatch.' });
        }
      } catch {
        return res.status(403).json({ message: 'Verification session expired. Please verify again.' });
      }
    }

    let claim = await Claim.findOne({
      foundItem: foundItem._id,
      claimant: req.user._id,
    });

    if (claim) {
      return res.status(200).json({
        message: 'You have already submitted a claim for this item.',
        claim,
      });
    }

    let validLostId = null;
    if (lostItemId && isValidObjectId(lostItemId)) {
      const lostDoc = await LostItem.findOne({ _id: lostItemId, reporter: req.user._id });
      if (lostDoc) {
        validLostId = lostDoc._id;
        lostDoc.status = 'Claimed';
        await lostDoc.save();
      }
    }

    claim = await Claim.create({
      foundItem: foundItem._id,
      lostItem: validLostId,
      claimant: req.user._id,
      finder: foundItem.finder,
      verification: verification._id,
      status: 'Claimed',
      message: String(message).trim(),
      pickupNote: String(pickupNote).trim(),
      confirmedByClaimant: true,
    });

    foundItem.status = 'Claimed';
    foundItem.claimedBy = req.user._id;
    await foundItem.save();

    await Notification.create({
      user: foundItem.finder,
      type: 'claim_created',
      title: 'New verified claim received',
      message: `${req.user.name} submitted a verified claim for "${foundItem.itemName}". Coordinate pickup and mark as Returned once handed over.`,
      link: '/dashboard',
      metadata: { claimId: String(claim._id), foundItemId: String(foundItem._id) },
    });

    return res.status(201).json({
      message: 'Claim submitted! Coordinate pickup with the finder.',
      claim,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listMyClaims(req, res, next) {
  try {
    const claims = await Claim.find({
      $or: [{ claimant: req.user._id }, { finder: req.user._id }],
    })
      .populate('foundItem', 'itemName category approximateLocation dateFound status publicImages')
      .populate('claimant', 'name email department')
      .populate('finder', 'name email department')
      .sort({ createdAt: -1 });

    return res.json({ claims });
  } catch (err) {
    return next(err);
  }
}

export async function confirmClaimReturned(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid claim ID.' });
    }

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found.' });
    }

    const isFinder = String(claim.finder) === String(req.user._id);
    const isClaimant = String(claim.claimant) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isFinder && !isClaimant && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update this claim.' });
    }

    if (isFinder || isAdmin) claim.confirmedByFinder = true;
    if (isClaimant || isAdmin) claim.confirmedByClaimant = true;

    // Finder or Admin confirmation (or claimant confirmation) completes return handoff
    claim.status = 'Returned';
    claim.returnedAt = new Date();
    await claim.save();

    const foundItem = await FoundItem.findById(claim.foundItem);
    if (foundItem) {
      foundItem.status = 'Returned';
      foundItem.returnedAt = new Date();
      foundItem.claimedBy = claim.claimant;
      await foundItem.save();
    }

    if (claim.lostItem) {
      await LostItem.updateOne({ _id: claim.lostItem }, { status: 'Returned' });
    }

    await Promise.all([
      Notification.create({
        user: claim.claimant,
        type: 'item_returned',
        title: 'Item marked as Returned!',
        message: `"${foundItem?.itemName || 'Your item'}" has been marked as Returned. Thank you for using Campus Finder!`,
        link: '/dashboard',
      }),
      Notification.create({
        user: claim.finder,
        type: 'item_returned',
        title: 'Return confirmed!',
        message: `Thank you for returning "${foundItem?.itemName || 'the item'}" to its rightful owner.`,
        link: '/dashboard',
      }),
    ]);

    return res.json({
      message: 'Item successfully marked as Returned!',
      claim,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateClaimStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid claim ID.' });
    }
    if (![...ITEM_STATUSES, 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid claim status.' });
    }

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({ message: 'Claim not found.' });
    }

    const isFinder = String(claim.finder) === String(req.user._id);
    if (!isFinder && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the finder or admin can update claim status.' });
    }

    claim.status = status;
    if (status === 'Returned') {
      claim.returnedAt = new Date();
      claim.confirmedByFinder = true;
    }
    await claim.save();

    const foundItem = await FoundItem.findById(claim.foundItem);
    if (foundItem) {
      if (status === 'Rejected') {
        foundItem.status = 'Found';
        foundItem.claimedBy = null;
      } else {
        foundItem.status = status;
        if (status === 'Returned') foundItem.returnedAt = new Date();
      }
      await foundItem.save();
    }

    return res.json({ message: `Claim status updated to ${status}.`, claim });
  } catch (err) {
    return next(err);
  }
}
