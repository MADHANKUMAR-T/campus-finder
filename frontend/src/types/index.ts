export type ItemStatus =
  | 'Lost'
  | 'Found'
  | 'Pending Verification'
  | 'Claimed'
  | 'Returned'
  | 'Closed';

export interface User {
  id: string;
  name: string;
  email: string;
  collegeId: string;
  department: string;
  phone: string;
  role: 'user' | 'admin';
  isEmailVerified: boolean;
  isSuspended: boolean;
  reportCount: number;
  createdAt: string;
}

export interface ItemImage {
  url: string;
  publicId: string;
}

export interface VerificationQuestionPrompt {
  id: string;
  prompt: string;
}

export interface FoundItem {
  id: string;
  finderId: string;
  itemName: string;
  category: string;
  publicDescription: string;
  approximateLocation: string;
  dateFound: string;
  publicImages: ItemImage[];
  verificationQuestions: VerificationQuestionPrompt[];
  status: ItemStatus;
  claimedBy: string | null;
  returnedAt: string | null;
  isFlagged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RevealedFoundItem extends FoundItem {
  additionalDetails: string;
  exactLocation: string;
  privateImages: ItemImage[];
  finderContact: {
    finderName: string;
    contactPhone: string;
    contactEmail: string;
  };
}

export interface LostItem {
  id: string;
  reporter: {
    id: string;
    name: string;
    department: string;
  };
  itemName: string;
  category: string;
  description: string;
  images: ItemImage[];
  locationLost: string;
  dateLost: string;
  contactInfo: {
    phone: string;
    email: string;
    preferredMethod: 'email' | 'phone' | 'both';
  } | null;
  status: ItemStatus;
  isFlagged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SmartMatch {
  score: number;
  matchLevel: string;
  reasons: string[];
  foundItem: FoundItem;
}

export interface ClaimRecord {
  _id: string;
  foundItem: {
    _id: string;
    itemName: string;
    category: string;
    approximateLocation: string;
    dateFound: string;
    status: ItemStatus;
    publicImages: ItemImage[];
  };
  claimant: { _id: string; name: string; email?: string; department?: string; phone?: string };
  finder: { _id: string; name: string; email?: string; department?: string };
  status: ItemStatus | 'Rejected';
  message: string;
  pickupNote: string;
  confirmedByFinder: boolean;
  confirmedByClaimant: boolean;
  returnedAt: string | null;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface PublicStats {
  lostItemsReported: number;
  foundItemsUploaded: number;
  itemsReturned: number;
  activeCampusUsers: number;
}
