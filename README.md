<<<<<<< HEAD
# Campus Finder — Smart Campus Lost & Found Platform

Campus Finder is a full-stack Lost & Found web application for college campuses. Students, faculty, and staff can report lost items, upload found items with three custom ownership verification questions, match lost reports automatically, and safely reveal finder contact details only after server-side verification succeeds.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion, Lucide React
- **Backend:** Node.js, Express.js, Helmet, express-rate-limit, Multer
- **Database:** MongoDB + Mongoose (with automatic `MongoMemoryServer` development fallback when `MONGODB_URI` is unset)
- **Auth & Security:** JWT authentication, bcrypt password hashing, college email domain validation, HMAC-SHA256 + timing-safe verification answer checking, short-lived server verification grants
- **Image Storage:** Cloudinary (when configured) or validated local disk storage (`backend/uploads/`) in development mode

---

## Project Structure

```text
campus-finder/
├── package.json                # Root workspace scripts (dev, build, seed)
├── .env.example                # Reference environment variables
├── backend/
│   ├── .env.example
│   ├── uploads/                # Local dev uploads & seed SVGs
│   └── src/
│       ├── app.js              # Express app & middleware pipeline
│       ├── server.js           # Startup & graceful shutdown
│       ├── config/             # env, db, cloudinary/local storage, constants
│       ├── models/             # User, LostItem, FoundItem, Verification, Claim, Notification, ModerationReport
│       ├── middleware/         # JWT auth, rate limiters, image validation, sanitization
│       ├── utils/              # crypto/HMAC verification, email, smart matching, DTO serializers
│       ├── controllers/        # Auth, Lost, Found, Verification, Claims, Dashboard, Admin
│       ├── routes/             # REST API routes
│       └── seed/               # Idempotent sample data & seed CLI
└── frontend/
    ├── index.html
    ├── vite.config.ts          # Dev proxy (/api, /uploads -> localhost:5000)
    └── src/
        ├── components/         # Navbar, Footer, ItemCard, StatusBadge, SmartMatchesPanel, Dialogs
        ├── context/            # AuthContext, ToastContext
        ├── lib/                # API client & constants
        └── pages/              # Home, Lost/Found Listings, Upload/Report, Verify, Dashboard, Admin, Auth
```

---

## Setup & Installation

### 1. Prerequisites
- **Node.js** v18+ (v20 recommended)
- **MongoDB** (optional in development — if `MONGODB_URI` is empty, the backend automatically starts an isolated in-memory MongoDB instance via `mongodb-memory-server`)

### 2. Install Dependencies

From the project root (`campus-finder/`):

```bash
npm run install:all
```

### 3. Configure Environment Variables

Copy the example files if you want to connect external MongoDB, Cloudinary, or SMTP services:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key variables in `backend/.env`:
- `MONGODB_URI` — MongoDB connection string (leave blank in development to use `MongoMemoryServer`)
- `JWT_SECRET` & `VERIFICATION_SECRET` — Strong secrets for tokens and answer hashing
- `ALLOWED_EMAIL_DOMAINS` — Comma-separated college email suffixes/domains (default: `.edu,.ac.in,.ac.uk,.edu.au,campus.edu`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional; falls back to `backend/uploads/` in development
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — Optional; logs verification & password-reset links to console/dev UI when unconfigured

### 4. Start Development Servers

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api/health

In development (`AUTO_SEED_DEV=true`), the server automatically seeds sample campus users, lost reports, and found items when starting with an empty database.

To manually run the seed script against an external MongoDB database:

```bash
npm run seed
# Or reset and reseed:
node backend/src/seed/seedData.js --force
```

---

## Demo Accounts (Seeded in Dev Mode)

- **Admin:** `admin@campus.edu` / `AdminPass123!`
- **Student 1:** `alex.rivera@campus.edu` / `Student123!`
- **Student 2:** `priya.patel@campus.edu` / `Student123!`

---

## Security Highlights

- Public `FoundItem` endpoints strip `finderName`, `contactPhone`, `contactEmail`, `additionalDetails`, `exactLocation`, `privateImages`, and `verificationQuestions[].answerHash`.
- Verification answers are normalized, HMAC-SHA256 hashed per item and question index, and compared with `crypto.timingSafeEqual`.
- Failed attempts never disclose which individual question was wrong, are rate-limited, and trigger a temporary lockout after 5 failures.
- Successful verification issues a short-lived, server-persisted verification grant checked before revealing contact info or creating a claim.
=======
# campus-finder
Campus Lost and Found Platform
>>>>>>> cd99d13d14d19a63110963ec83d3612454fcf4fc
