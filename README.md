# The Shelf — Course Platform

Single-page course marketplace. Google sign-in, an admin panel for managing
courses/banners/PDFs, and PayHere checkout. Deploys to Vercel; Firebase
handles auth, data, and file storage.

## Stack

- **Frontend**: React + Vite, React Router, hand-rolled styling (no UI kit)
- **Auth & data**: Firebase Auth (Google), Firestore, Firebase Storage
- **Payments**: PayHere JS SDK, with hash generation + webhook verification
  in two small Vercel serverless functions (`/api`)
- **Hosting**: Vercel

## Why there's a tiny backend even though you asked for client-side-only

PayHere requires a hash built from your **merchant secret**. That secret
can't safely live in browser JavaScript — anyone could view-source it and
forge a "successful payment" to unlock courses for free. So there are
exactly two server endpoints:

- `api/payhere-hash.js` — generates the checkout hash using your secret
  (which lives only in Vercel's server environment, never shipped to the browser)
- `api/payhere-notify.js` — receives PayHere's payment webhook, verifies its
  signature, and marks the purchase `completed` in Firestore using the
  Firebase Admin SDK (server-side, bypasses Firestore rules)

Everything else is exactly as client-driven as you'd expect from a
Firebase + Vercel app.

## 1. Firebase setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Authentication** → Sign-in method → enable **Google**.
3. **Firestore Database** → create database (production mode).
4. **Storage** → set up default bucket.
5. In Project settings → General → "Your apps" → add a **Web app**. Copy the
   config values into `.env.local` (see `.env.example`) as the `VITE_FIREBASE_*` vars.
6. In Project settings → **Service accounts** → "Generate new private key".
   This JSON gives you `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and
   `FIREBASE_PRIVATE_KEY` — these go into **Vercel's** environment variables
   (server-side only), not `.env.local`, and definitely not into git.
7. Open `firestore.rules` and `storage.rules`, replace
   `"youradmin@gmail.com"` with your real admin email in both, then deploy
   them:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init firestore storage   # point at this project, keep existing rules files
   firebase deploy --only firestore:rules,storage:rules
   ```

## 2. PayHere setup

1. Sign up at [payhere.lk](https://www.payhere.lk) as a merchant.
2. Side menu → **Integrations** → copy your **Merchant ID**.
3. Add your domain (use `localhost` while developing, your real Vercel
   domain once deployed) and generate a **Merchant Secret** for it.
   Domain approval can take up to 24 hours.
4. Put `PAYHERE_MERCHANT_ID` and `PAYHERE_MERCHANT_SECRET` into Vercel's
   environment variables (server-side). Put `VITE_PAYHERE_MERCHANT_ID` (same
   ID, public) into both `.env.local` and Vercel.
5. Keep `VITE_PAYHERE_SANDBOX=true` until you've tested end-to-end with
   PayHere's sandbox test cards, then switch to `false` for production.
6. PayHere's webhook (`notify_url`) must hit a public HTTPS URL — this only
   works once deployed to Vercel, not on `localhost`. Test the buy flow for
   real on a preview deployment.

## 3. Local development

```bash
npm install
cp .env.example .env.local   # fill in the VITE_ values
npm run dev
```

The two `/api` functions won't run under plain `vite dev`. To test them
locally, install the Vercel CLI and run `vercel dev` instead — it serves
both the frontend and the serverless functions together.

## 4. Set yourself up as admin

In `.env.local` / Vercel, set `VITE_ADMIN_EMAIL` to your Gmail address.
Sign in with that Google account and you'll see an **Admin** link in the
nav bar, leading to `/admin`.

## 5. Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Then in the Vercel dashboard, add **all** the variables from `.env.example`
under Project Settings → Environment Variables — the `VITE_*` ones and the
server-only ones (`PAYHERE_MERCHANT_SECRET`, `FIREBASE_PRIVATE_KEY`, etc).
Redeploy after adding them.

Finally, go back to PayHere's Integrations page and add your real Vercel
domain so the merchant secret is valid for it.

## Data model (Firestore)

- `courses/{id}` — `title, code, description, price, currency, pdfUrl, pdfPath, bannerUrl, bannerPath, published, createdAt`
- `settings/banner` — homepage hero: `eyebrow, title, subtitle, imageUrl`
- `purchases/{orderId}` — `userId, userEmail, courseId, orderId, amount, currency, status (pending|completed|failed), createdAt`

## A note on PDF access (read before launch)

Storage rules let any **signed-in** user read `course-pdfs/*` if they have
the direct URL — the app only ever shows that URL to users with a
`completed` purchase, but Storage rules alone can't check purchase status.
For a v1 this is a reasonable tradeoff. If you want stronger protection
later, swap public download URLs for short-lived signed URLs minted by a
small server function on each request.
