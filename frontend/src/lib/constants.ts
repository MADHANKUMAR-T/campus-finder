export const ITEM_CATEGORIES = [
  'Electronics',
  'ID & Cards',
  'Bags & Backpacks',
  'Books & Notes',
  'Keys',
  'Clothing & Accessories',
  'Wallets',
  'Bottles & Gear',
  'Other',
] as const;

export const CAMPUS_LOCATIONS = [
  'Main Library',
  'Engineering Block',
  'Science Building',
  'Student Union',
  'Central Cafeteria',
  'Sports Complex',
  'Auditorium',
  'North Hostel',
  'South Hostel',
  'Parking Lot & Bus Stop',
  'Admin Building',
  'Campus Quad',
] as const;

export const ITEM_STATUSES = [
  'Lost',
  'Found',
  'Pending Verification',
  'Claimed',
  'Returned',
  'Closed',
] as const;

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
