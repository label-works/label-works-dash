# Label Works

Next.js 16, Firebase (Auth + Firestore), Redux Toolkit and the Meta Graph API for Facebook / Instagram publishing.
Dashboard UI based on [next-shadcn-admin-dashboard](https://github.com/arhamkhnz/next-shadcn-admin-dashboard) (MIT, see LICENSE).

## Run

    npm install
    cp .env.example .env.local   # fill in the keys
    npm run dev

Without Firebase keys, development mode shows the dashboard as a "Dev Preview" user.

## Firebase setup
1. Create a project, add a Web app, enable Authentication (Email/Password and Google).
2. Create a Firestore database and deploy `firestore.rules`.
3. Put the web config and a service account key in `.env.local`.

## Meta setup
1. Create an app at developers.facebook.com and add Facebook Login.
2. Add the redirect URI `<NEXT_PUBLIC_APP_URL>/api/meta/callback`.
3. Instagram must be a Business or Creator account linked to a Facebook Page.
4. In development mode only people with a role on the app can connect. Public users require App Review.

## Where things live
- `src/lib/firebase/` client auth
- `src/lib/redux/` store and slices
- `src/server/` sessions, Firebase Admin, Meta API
- `src/app/api/` auth and Meta routes
- `src/app/(main)/dashboard/social/` publishing screen

The template's theme preferences still use Zustand; application state uses Redux.
