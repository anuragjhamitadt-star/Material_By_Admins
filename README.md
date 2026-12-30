# Materials by Admins

Static website (React + Vite). Uses Firebase project materials-6083a. Admin page: add #/desk-dd76b8754d7fd42e to the address.

## Run locally
    npm install
    npm run dev

## Deploy (Firebase Hosting, settings in firebase.json)
- Publish: `npx firebase-tools deploy --only hosting`
- Test copy first: `npx firebase-tools hosting:channel:deploy staging`

## Build settings
- Build command: `npm run build`
- Output folder: `dist`
- Node.js: 22.12 or newer

## Edit the content
Dummy subjects, resources and admin profiles are in `src/data/starterData.ts`.
Images are in `public/images/`.
