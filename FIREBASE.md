# Firebase setup — Traders Lens

Traders Lens uses **Firebase Authentication** + **Cloud Firestore** for data, and **Firebase Hosting** to serve the Next.js website.

---

## Deploy the website (Firebase Hosting)

### Prerequisites

1. Auth + Firestore already set up (sections below)
2. **Blaze plan** (pay-as-you-go) — required for Next.js on Firebase Hosting  
   (you still get free quotas; card on file only)
   - Console → ⚙️ Project settings → **Usage and billing** → modify plan → **Blaze**
3. `.env.local` filled with your web config (used at build time)

### Deploy commands

```bash
cd ~/traders-lens

# 1. Log in (browser opens once)
npx firebase login

# 2. Enable Next.js / web frameworks support
npx firebase experiments:enable webframeworks

# 3. Confirm project
npx firebase use traders-lens

# 4. Deploy site + Firestore rules
npm run deploy
# or only hosting:
# npm run deploy:hosting
```

After deploy, your URL is typically:

`https://traders-lens.web.app`  
or  
`https://traders-lens.firebaseapp.com`

### Authorized domains

**Authentication → Settings → Authorized domains** — add:

- `traders-lens.web.app`
- `traders-lens.firebaseapp.com`
- (and any custom domain later)

### Redeploy after code changes

```bash
git pull   # if needed
npm run deploy:hosting
```

---

## Backend setup (Auth + Firestore)

## 1. Create a Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/)
2. **Add project** → name it (e.g. `traders-lens`)
3. Disable Google Analytics if you don’t need it (optional)

## 2. Register a web app

1. Project **Settings** (gear) → **Your apps** → **Web** (`</>`)
2. App nickname: `Traders Lens`
3. Copy the `firebaseConfig` values

## 3. Environment variables

```bash
cp .env.example .env.local
```

Fill in:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

Restart the dev server after saving (`.env.local` is only read at startup).

## 4. Enable Authentication

1. Console → **Build** → **Authentication** → **Get started**
2. **Sign-in method** → enable:
   - **Email/Password**
   - **Google** (set a support email when prompted)
3. **Settings** → **Authorized domains**
   - `localhost` is included by default
   - Add your production domain (e.g. `traders-lens.vercel.app`)

## 5. Create Firestore

1. **Build** → **Firestore Database** → **Create database**
2. Start in **production mode**
3. Pick a region close to you

### Security rules (required for delete)

In **Firestore → Rules**, paste the full contents of `firestore.rules` from this repo, then click **Publish**.

Without published rules, create/read may work with loose defaults, but **delete** often fails with **Missing or insufficient permissions**.

Rules require:
- User is signed in (`request.auth != null`)
- Document field `userId` equals `request.auth.uid`

If old trades lack a `userId` field, delete will fail until you re-create them or fix the field in the console.

### Index note

Simple `where("userId", "==", uid)` queries work without a composite index. If Firebase asks you to create an index later, follow the console link.

## 6. Data model

Collection: `trades`

Each document id = trade id. Fields include:

| Field | Notes |
|-------|--------|
| `userId` | Firebase Auth uid (required for rules) |
| `id`, `symbol`, `direction`, `tradeType`, `status` | Core |
| `entryDate`, `exitDate`, `entryPrice`, `exitPrice`, `quantity` | Execution |
| `stopLoss`, `takeProfit`, `fees`, `riskAmount` | Risk |
| `setup`, `tags`, `emotion`, `notes`, `thesis` | Journal |
| `createdAt`, `updatedAt` | ISO timestamps |

## 7. How the app behaves

| State | Storage |
|-------|---------|
| Firebase env **missing** | IndexedDB only (offline, no login) |
| Firebase configured, **signed in** | **Firestore** (syncs across devices) |
| Guest mode (`NEXT_PUBLIC_ALLOW_LOCAL_GUEST=true`) | IndexedDB this browser only |

- **Trades → Migrate local → cloud** uploads IndexedDB trades after sign-in
- **Export / Import** JSON still works for backups

## 8. Deploy (Vercel)

1. Push the repo
2. Vercel project → **Settings → Environment Variables**
3. Add the same `NEXT_PUBLIC_FIREBASE_*` values
4. Redeploy
5. Add the Vercel domain under Firebase **Authorized domains**

## 9. Spark (free) checklist

- [ ] Auth: Email + Google enabled  
- [ ] Firestore created  
- [ ] Rules published from `firestore.rules`  
- [ ] `.env.local` filled  
- [ ] `npm run dev` → open `/login` → create account → log a trade  
- [ ] Open another browser / device → sign in → trade appears  

## Troubleshooting

| Error | Fix |
|-------|-----|
| `auth/operation-not-allowed` | Enable Email/Password or Google in Auth |
| `auth/unauthorized-domain` | Add domain in Auth → Settings |
| `Missing or insufficient permissions` | Publish `firestore.rules` |
| `Firebase is not configured` | Check `.env.local` and restart `next dev` |
| Google popup blocked | Allow popups for localhost |
