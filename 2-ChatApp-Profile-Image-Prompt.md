# ChatApp — Feature: Profile Image Improvements

## Role
Act as a senior full-stack engineer working on an existing MERN chat app. Implement **only this one feature**: better profile picture handling.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend, **Cloudinary** for image storage (already integrated in `backend/src/lib/cloudinary.js`).
- Relevant existing files: `backend/src/controllers/auth.controller.js` (`updateProfile`), `frontend/src/pages/ProfilePage.jsx`, `frontend/src/components/ChatHeader.jsx`.
- Currently the app likely uploads whatever image file the user picks, as-is, to Cloudinary.

## What to build

### 1. Client-side cropping before upload
- Add an image-cropping step when a user selects a new profile picture, so they can crop to a square before it uploads (use a library like `react-easy-crop`).
- Flow: user picks file → crop modal opens with a circular/square crop guide → user confirms crop → cropped image (as base64 or blob) is what gets sent to the existing upload logic, not the raw original file.

### 2. Remove profile picture
- Add a "Remove photo" option on the profile page that reverts the user's `profilePic` field to a default/empty state (falls back to whatever default avatar the app already uses elsewhere, e.g. `/avatar.png`).
- Backend: `updateProfile` should accept a way to clear the picture (e.g. `profilePic: null`) and handle it — don't just silently ignore it.

### 3. View full-size profile picture
- When clicking on another user's avatar (in `ChatHeader.jsx` or the sidebar), open a simple full-size image modal/lightbox instead of nothing happening.
- Clicking outside the modal or pressing Escape closes it.

## Technical constraints
- Keep using Cloudinary for storage — don't switch providers.
- Tailwind + DaisyUI for styling, consistent with the rest of the app.
- Mobile-responsive: cropping UI and the lightbox modal must work well on touch screens.
- Don't change unrelated parts of `ProfilePage.jsx` or `auth.controller.js` beyond what's needed for this feature.

## Deliverable format
1. Backend changes (if any) to `auth.controller.js` / routes.
2. Frontend changes: cropping modal component, updated `ProfilePage.jsx`, new lightbox component, updated `ChatHeader.jsx`.
3. Manual test steps (upload+crop a new picture, remove picture, view another user's picture full-size).
4. New dependency added (e.g. `react-easy-crop`) and why.
