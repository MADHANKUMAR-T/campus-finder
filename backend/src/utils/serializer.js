export function serializeUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    collegeId: user.collegeId || '',
    department: user.department || '',
    phone: user.phone || '',
    role: user.role,
    isEmailVerified: Boolean(user.isEmailVerified),
    isSuspended: Boolean(user.isSuspended),
    reportCount: user.reportCount || 0,
    createdAt: user.createdAt,
  };
}

/**
 * Public FoundItem DTO — strictly strips contact info, finder name,
 * private images, exact location, additional details, and verification answers.
 */
export function serializePublicFoundItem(item) {
  if (!item) return null;
  const finderId =
    item.finder && typeof item.finder === 'object' && item.finder._id
      ? String(item.finder._id)
      : String(item.finder);

  return {
    id: String(item._id),
    finderId,
    itemName: item.itemName,
    category: item.category,
    publicDescription: item.publicDescription,
    approximateLocation: item.approximateLocation,
    dateFound: item.dateFound,
    publicImages: Array.isArray(item.publicImages) ? item.publicImages : [],
    verificationQuestions: Array.isArray(item.verificationQuestions)
      ? item.verificationQuestions.map((q) => ({
          id: String(q._id),
          prompt: q.prompt,
        }))
      : [],
    status: item.status,
    claimedBy: item.claimedBy ? String(item.claimedBy._id || item.claimedBy) : null,
    returnedAt: item.returnedAt || null,
    isFlagged: Boolean(item.isFlagged),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

/**
 * Revealed FoundItem DTO — ONLY returned after valid server-side verification,
 * or to the item owner / administrator.
 */
export function serializeRevealedFoundItem(item) {
  if (!item) return null;
  return {
    ...serializePublicFoundItem(item),
    additionalDetails: item.additionalDetails || '',
    exactLocation: item.exactLocation || '',
    privateImages: Array.isArray(item.privateImages) ? item.privateImages : [],
    finderContact: {
      finderName: item.finderName || '',
      contactPhone: item.contactPhone || '',
      contactEmail: item.contactEmail || '',
    },
  };
}

export function serializeLostItem(item, { includeContact = false } = {}) {
  if (!item) return null;
  const reporterObj =
    item.reporter && typeof item.reporter === 'object' && item.reporter._id
      ? {
          id: String(item.reporter._id),
          name: item.reporter.name,
          department: item.reporter.department || '',
        }
      : { id: String(item.reporter), name: 'Campus Member', department: '' };

  return {
    id: String(item._id),
    reporter: reporterObj,
    itemName: item.itemName,
    category: item.category,
    description: item.description,
    images: Array.isArray(item.images) ? item.images : [],
    locationLost: item.locationLost,
    dateLost: item.dateLost,
    contactInfo: includeContact
      ? item.contactInfo || { phone: '', email: '', preferredMethod: 'both' }
      : null,
    status: item.status,
    isFlagged: Boolean(item.isFlagged),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}
