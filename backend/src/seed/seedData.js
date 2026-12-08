import bcrypt from 'bcryptjs';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from '../models/User.js';
import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Verification } from '../models/Verification.js';
import { Claim } from '../models/Claim.js';
import { Notification } from '../models/Notification.js';
import { ModerationReport } from '../models/ModerationReport.js';
import { LOCAL_UPLOADS_DIR } from '../config/cloudinary.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { hashVerificationAnswer } from '../utils/crypto.js';

function createItemSvg({ title, subtitle, bg, accent, iconPath }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>
  <rect width="800" height="560" rx="24" fill="url(#g)"/>
  <circle cx="670" cy="110" r="140" fill="${accent}" opacity="0.12"/>
  <circle cx="130" cy="460" r="120" fill="${accent}" opacity="0.1"/>
  <rect x="290" y="120" width="220" height="220" rx="40" fill="#FFFFFF" fill-opacity="0.1" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="2"/>
  <g transform="translate(340, 170) scale(5)" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    ${iconPath}
  </g>
  <text x="400" y="405" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#FFFFFF" text-anchor="middle">${title}</text>
  <text x="400" y="445" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="18" fill="#CBD5E1" text-anchor="middle">${subtitle}</text>
</svg>`;
}

const SEED_IMAGES = [
  {
    filename: 'seed-headphones.svg',
    svg: createItemSvg({
      title: 'Over-Ear Wireless Headphones',
      subtitle: 'Main Library • Quiet Study Wing',
      bg: '#1E3A8A',
      accent: '#3B82F6',
      iconPath: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    }),
  },
  {
    filename: 'seed-bottle.svg',
    svg: createItemSvg({
      title: 'Insulated Water Bottle',
      subtitle: 'Sports Complex • Locker Bench',
      bg: '#0F766E',
      accent: '#14B8A6',
      iconPath: '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2z"/><path d="M9 5h6"/>',
    }),
  },
  {
    filename: 'seed-idcard.svg',
    svg: createItemSvg({
      title: 'Campus ID Card & Lanyard',
      subtitle: 'Student Union • Mezzanine Desk',
      bg: '#1D4ED8',
      accent: '#60A5FA',
      iconPath: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M14 10h4"/><path d="M14 14h4"/><path d="M6 16c.8-1.5 2-2 3-2s2.2.5 3 2"/>',
    }),
  },
  {
    filename: 'seed-calculator.svg',
    svg: createItemSvg({
      title: 'Graphing Calculator',
      subtitle: 'Science Building • Lab 204',
      bg: '#312E81',
      accent: '#818CF8',
      iconPath: '<rect x="5" y="2" width="14" height="20" rx="2"/><rect x="8" y="5" width="8" height="5" rx="1"/><path d="M8 14h2"/><path d="M14 14h2"/><path d="M8 18h2"/><path d="M14 18h2"/>',
    }),
  },
  {
    filename: 'seed-backpack.svg',
    svg: createItemSvg({
      title: 'Canvas Campus Backpack',
      subtitle: 'Central Cafeteria • Patio Table',
      bg: '#1E293B',
      accent: '#38BDF8',
      iconPath: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10z"/><path d="M9 6V4a3 3 0 0 1 6 0v2"/><path d="M8 14h8"/>',
    }),
  },
  {
    filename: 'seed-earbuds.svg',
    svg: createItemSvg({
      title: 'Wireless Earbuds Charging Case',
      subtitle: 'Auditorium • Row G',
      bg: '#065F46',
      accent: '#34D399',
      iconPath: '<rect x="4" y="5" width="16" height="14" rx="5"/><path d="M4 11h16"/><circle cx="12" cy="14" r="1"/>',
    }),
  },
  {
    filename: 'seed-laptop-sleeve.svg',
    svg: createItemSvg({
      title: 'Laptop Sleeve & USB-C Charger',
      subtitle: 'Engineering Block • Room 302',
      bg: '#1E40AF',
      accent: '#93C5FD',
      iconPath: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
    }),
  },
  {
    filename: 'seed-keys.svg',
    svg: createItemSvg({
      title: 'Dorm & Bike Keyring',
      subtitle: 'North Hostel • Bike Rack',
      bg: '#334155',
      accent: '#60A5FA',
      iconPath: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    }),
  },
];

async function ensureSeedImages() {
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await Promise.all(
    SEED_IMAGES.map((img) =>
      fs.writeFile(path.join(LOCAL_UPLOADS_DIR, img.filename), img.svg, 'utf8')
    )
  );
}

export async function runSeed({ force = false } = {}) {
  await ensureSeedImages();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, reason: 'Database already populated' };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      LostItem.deleteMany({}),
      FoundItem.deleteMany({}),
      Verification.deleteMany({}),
      Claim.deleteMany({}),
      Notification.deleteMany({}),
      ModerationReport.deleteMany({}),
    ]);
  }

  const adminPass = await bcrypt.hash('AdminPass123!', 12);
  const studentPass = await bcrypt.hash('Student123!', 12);

  const [admin, alex, priya, marcus] = await User.create([
    {
      name: 'Dr. Elena Vance',
      email: 'admin@campus.edu',
      collegeId: 'STAFF-001',
      department: 'Campus Safety & Student Affairs',
      phone: '+1 (555) 201-4400',
      passwordHash: adminPass,
      role: 'admin',
      isEmailVerified: true,
    },
    {
      name: 'Alex Rivera',
      email: 'alex.rivera@campus.edu',
      collegeId: 'CS-2026-114',
      department: 'Computer Science',
      phone: '+1 (555) 318-9021',
      passwordHash: studentPass,
      role: 'user',
      isEmailVerified: true,
    },
    {
      name: 'Priya Patel',
      email: 'priya.patel@campus.edu',
      collegeId: 'EE-2025-087',
      department: 'Electrical Engineering',
      phone: '+1 (555) 482-1193',
      passwordHash: studentPass,
      role: 'user',
      isEmailVerified: true,
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@campus.edu',
      collegeId: 'AR-2026-042',
      department: 'Architecture',
      phone: '+1 (555) 609-7734',
      passwordHash: studentPass,
      role: 'user',
      isEmailVerified: true,
    },
  ]);

  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  const foundItemsSpec = [
    {
      finder: marcus._id,
      itemName: 'Noise-Canceling Wireless Headphones',
      category: 'Electronics',
      publicDescription:
        'Found a pair of over-ear wireless headphones inside a protective hard-shell carrying case on the 3rd floor quiet reading table.',
      additionalDetails:
        'Case has a tiny blue star sticker tucked under the mesh pocket inside and USB-C cable coiled inside.',
      approximateLocation: 'Main Library',
      exactLocation: 'Main Library — 3rd Floor Quiet Study Wing, Table 12',
      dateFound: daysAgo(1),
      publicImages: [{ url: '/uploads/seed-headphones.svg', publicId: 'seed-headphones' }],
      finderName: marcus.name,
      contactPhone: marcus.phone,
      contactEmail: marcus.email,
      status: 'Found',
      questions: [
        { prompt: 'What is the color of the headphones?', answer: 'black' },
        { prompt: 'What brand are the headphones?', answer: 'sony' },
        {
          prompt: 'What small sticker is tucked inside the carrying case mesh pocket?',
          answer: 'blue star',
        },
      ],
    },
    {
      finder: alex._id,
      itemName: 'Insulated Stainless Water Bottle',
      category: 'Bottles & Gear',
      publicDescription:
        'Wide-mouth insulated metal water bottle left beside the indoor court benches after intramural practice.',
      additionalDetails: 'Has a small dent along the bottom rim and a matte chug cap.',
      approximateLocation: 'Sports Complex',
      exactLocation: 'Sports Complex — Court B East Bleachers',
      dateFound: daysAgo(2),
      publicImages: [{ url: '/uploads/seed-bottle.svg', publicId: 'seed-bottle' }],
      finderName: alex.name,
      contactPhone: alex.phone,
      contactEmail: alex.email,
      status: 'Found',
      questions: [
        { prompt: 'What color is the water bottle?', answer: 'teal' },
        { prompt: 'What brand is printed near the base?', answer: 'hydro flask' },
        { prompt: 'What distinguishing mark is on the bottom rim?', answer: 'small dent' },
      ],
    },
    {
      finder: priya._id,
      itemName: 'Student ID Card & Campus Lanyard',
      category: 'ID & Cards',
      publicDescription:
        'Found a student campus access card inside a clear sleeve attached to a woven campus lanyard near the coffee kiosk.',
      additionalDetails: 'Cardholder also holds a transit tap card and an enamel robotics club pin.',
      approximateLocation: 'Student Union',
      exactLocation: 'Student Union — Ground Floor Mezzanine Bench',
      dateFound: daysAgo(1),
      publicImages: [{ url: '/uploads/seed-idcard.svg', publicId: 'seed-idcard' }],
      finderName: priya.name,
      contactPhone: priya.phone,
      contactEmail: priya.email,
      status: 'Found',
      questions: [
        { prompt: 'What color is the lanyard strap?', answer: 'navy blue' },
        { prompt: 'Which academic department is listed on the card?', answer: 'computer science' },
        { prompt: 'What enamel pin is attached to the lanyard?', answer: 'robotics club' },
      ],
    },
    {
      finder: alex._id,
      itemName: 'Scientific Graphing Calculator',
      category: 'Electronics',
      publicDescription:
        'Graphing calculator with slide-on hard cover left on a lab bench after the afternoon Physics II session.',
      additionalDetails: 'Handwritten initials M.P. on the battery door on the back.',
      approximateLocation: 'Science Building',
      exactLocation: 'Science Building — Physics Lab 204, Station 6',
      dateFound: daysAgo(3),
      publicImages: [{ url: '/uploads/seed-calculator.svg', publicId: 'seed-calculator' }],
      finderName: alex.name,
      contactPhone: alex.phone,
      contactEmail: alex.email,
      status: 'Found',
      questions: [
        { prompt: 'What color is the calculator body?', answer: 'black' },
        { prompt: 'What brand is the calculator?', answer: 'texas instruments' },
        { prompt: 'What initials are written on the back battery cover?', answer: 'mp' },
      ],
    },
    {
      finder: marcus._id,
      itemName: 'Canvas Daypack with Sketchbook',
      category: 'Bags & Backpacks',
      publicDescription:
        'Medium-sized canvas backpack left under a shaded patio table outside the cafeteria entrance. Contains a spiral sketchbook.',
      additionalDetails: 'Brass compass keychain clipped to the front zipper pull.',
      approximateLocation: 'Central Cafeteria',
      exactLocation: 'Central Cafeteria — South Patio Table 4',
      dateFound: daysAgo(4),
      publicImages: [{ url: '/uploads/seed-backpack.svg', publicId: 'seed-backpack' }],
      finderName: marcus.name,
      contactPhone: marcus.phone,
      contactEmail: marcus.email,
      status: 'Found',
      questions: [
        { prompt: 'What color is the backpack?', answer: 'olive green' },
        { prompt: 'What brand label is stitched on the front pocket?', answer: 'herschel' },
        { prompt: 'What keychain is attached to the front zipper?', answer: 'compass' },
      ],
    },
    {
      finder: priya._id,
      itemName: 'Wireless Earbuds Charging Case',
      category: 'Electronics',
      publicDescription:
        'Compact white charging case with earbuds found in the main auditorium after the evening guest lecture.',
      additionalDetails: 'Silicone protective sleeve with subtle matte finish.',
      approximateLocation: 'Auditorium',
      exactLocation: 'Auditorium — Row G, Seat 14',
      dateFound: daysAgo(6),
      publicImages: [{ url: '/uploads/seed-earbuds.svg', publicId: 'seed-earbuds' }],
      finderName: priya.name,
      contactPhone: priya.phone,
      contactEmail: priya.email,
      status: 'Returned',
      claimedBy: alex._id,
      returnedAt: daysAgo(5),
      questions: [
        { prompt: 'What color is the charging case?', answer: 'white' },
        { prompt: 'What brand are the earbuds?', answer: 'apple' },
        { prompt: 'What protective cover is around the case?', answer: 'green silicone' },
      ],
    },
  ];

  const createdFound = [];
  for (const spec of foundItemsSpec) {
    const doc = new FoundItem({
      finder: spec.finder,
      itemName: spec.itemName,
      category: spec.category,
      publicDescription: spec.publicDescription,
      additionalDetails: spec.additionalDetails,
      approximateLocation: spec.approximateLocation,
      exactLocation: spec.exactLocation,
      dateFound: spec.dateFound,
      publicImages: spec.publicImages,
      finderName: spec.finderName,
      contactPhone: spec.contactPhone,
      contactEmail: spec.contactEmail,
      status: spec.status,
      claimedBy: spec.claimedBy || null,
      returnedAt: spec.returnedAt || null,
      verificationQuestions: [],
    });
    doc.verificationQuestions = spec.questions.map((q, idx) => ({
      prompt: q.prompt,
      answerHash: hashVerificationAnswer(doc._id, idx, q.answer),
    }));
    await doc.save();
    createdFound.push(doc);
  }

  const lostItems = await LostItem.create([
    {
      reporter: priya._id,
      itemName: 'Sony Wireless Headphones in Hard Case',
      category: 'Electronics',
      description:
        'Left my black over-ear wireless headphones in their zippered case on the 3rd floor of the Main Library while packing up.',
      images: [{ url: '/uploads/seed-headphones.svg', publicId: 'seed-headphones' }],
      locationLost: 'Main Library',
      dateLost: daysAgo(1),
      contactInfo: { phone: priya.phone, email: priya.email, preferredMethod: 'both' },
      status: 'Lost',
    },
    {
      reporter: alex._id,
      itemName: 'Padded Laptop Sleeve & USB-C Charger',
      category: 'Electronics',
      description:
        'Charcoal 14-inch padded laptop sleeve containing a 65W USB-C charger and braided cable, left near Room 302.',
      images: [{ url: '/uploads/seed-laptop-sleeve.svg', publicId: 'seed-laptop-sleeve' }],
      locationLost: 'Engineering Block',
      dateLost: daysAgo(2),
      contactInfo: { phone: alex.phone, email: alex.email, preferredMethod: 'email' },
      status: 'Lost',
    },
    {
      reporter: marcus._id,
      itemName: 'Dorm Keyring with Brass Tag',
      category: 'Keys',
      description:
        'Set of three keys including a bike U-lock key and dorm room key on a black carabiner.',
      images: [{ url: '/uploads/seed-keys.svg', publicId: 'seed-keys' }],
      locationLost: 'North Hostel',
      dateLost: daysAgo(3),
      contactInfo: { phone: marcus.phone, email: marcus.email, preferredMethod: 'phone' },
      status: 'Lost',
    },
    {
      reporter: alex._id,
      itemName: 'Hydro Flask Water Bottle',
      category: 'Bottles & Gear',
      description:
        'Teal insulated bottle forgotten near the indoor basketball courts during evening intramurals.',
      images: [{ url: '/uploads/seed-bottle.svg', publicId: 'seed-bottle' }],
      locationLost: 'Sports Complex',
      dateLost: daysAgo(2),
      contactInfo: { phone: alex.phone, email: alex.email, preferredMethod: 'both' },
      status: 'Lost',
    },
  ]);

  // Create a completed verification & returned claim record for realistic stats & history
  const returnedFoundItem = createdFound[5];
  const sampleVerification = await Verification.create({
    foundItem: returnedFoundItem._id,
    user: alex._id,
    attemptCount: 1,
    failedAttempts: 0,
    status: 'verified',
    verifiedAt: daysAgo(5),
    history: [{ attemptedAt: daysAgo(5), success: true, ipAddress: '127.0.0.1' }],
  });

  await Claim.create({
    foundItem: returnedFoundItem._id,
    claimant: alex._id,
    finder: priya._id,
    verification: sampleVerification._id,
    status: 'Returned',
    message: 'Thank you so much for finding my earbuds case after the lecture!',
    confirmedByFinder: true,
    confirmedByClaimant: true,
    returnedAt: daysAgo(5),
  });

  await Notification.create([
    {
      user: priya._id,
      type: 'match_found',
      title: 'Potential match found on campus!',
      message:
        'A found item "Noise-Canceling Wireless Headphones" at Main Library matches your lost report.',
      link: `/found-items/${createdFound[0]._id}`,
    },
    {
      user: alex._id,
      type: 'item_returned',
      title: 'Item marked as Returned!',
      message: '"Wireless Earbuds Charging Case" was successfully returned to you.',
      link: '/dashboard',
      isRead: true,
    },
  ]);

  await ModerationReport.create({
    reporter: alex._id,
    targetType: 'LostItem',
    targetId: lostItems[2]._id,
    reportedUser: marcus._id,
    reason: 'Duplicate check requested',
    details: 'Checking whether this matches a similar keyring posted earlier in the week.',
    status: 'open',
  });

  console.log('[Seed] Campus Finder sample data created successfully.');
  console.log('[Seed] Demo Accounts:');
  console.log('  Admin:   admin@campus.edu / AdminPass123!');
  console.log('  Student: alex.rivera@campus.edu / Student123!');
  console.log('  Student: priya.patel@campus.edu / Student123!');
  return { seeded: true };
}

export async function seedDatabaseIfEmpty() {
  return runSeed({ force: false });
}

// Allow direct execution: node src/seed/seedData.js [--force]
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const force = process.argv.includes('--force');
  connectDatabase()
    .then(() => runSeed({ force }))
    .then((res) => {
      console.log('[Seed Result]', res);
      return disconnectDatabase();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
