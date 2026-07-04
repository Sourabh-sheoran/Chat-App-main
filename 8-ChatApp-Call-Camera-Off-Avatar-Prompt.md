# ChatApp — Feature: Show Profile Picture When Camera Is Off (Video Call)

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. This is a small addition to the **voice/video calling feature** (build after calling itself already works) — implement only this.

## Project Context
- **Stack:** React (Vite) + Tailwind + DaisyUI + Zustand frontend, WebRTC for calling.
- Relevant existing files: `frontend/src/components/CallModal.jsx`, `frontend/src/store/useCallStore.js` (from the calling feature).
- Problem: during a video call, if the other person's camera is off (either they never turned it on, or they toggled it off mid-call), the video box for them currently shows blank/black — it should show their profile picture instead, like WhatsApp/Zoom do.

## What to build

### Detecting camera-off state
- WebRTC exposes whether the remote video track is active/enabled. Track this in `useCallStore.js` as a boolean, e.g. `remoteCameraOn`, updated by listening to the remote `MediaStreamTrack`'s `enabled`/`muted` state changes on the video track, or by having the other side explicitly signal it via Socket.IO (e.g. a `call:camera-toggle` event carrying `{ userId, cameraOn: boolean }`) — the explicit signal is more reliable across browsers than inferring from the track alone, so prefer that approach.
- Same logic applies to your own camera toggle: when the local user turns their camera off/on via the existing mute/camera-toggle button, emit `call:camera-toggle` to the other party so their UI updates immediately.

### UI change in `CallModal.jsx`
- In the remote video area: when `remoteCameraOn` is `true`, show the video stream as normal (no change from current behavior).
- When `remoteCameraOn` is `false`, replace the video element's visible area with:
  - The other user's profile picture (already available from the chat/connection data — same `profilePic` field used elsewhere in the app), shown large and centered, circular or rounded-square consistent with avatars elsewhere in the app.
  - A subtle background (e.g. a blurred/dimmed version of their profile picture, or a solid dark background) behind the centered avatar so it doesn't look like a jarring blank box.
  - Their name and a small "Camera off" label/icon so it's clear this isn't a frozen video.
- Audio must keep working normally regardless of camera state — this only affects the video display, not the call connection itself.
- Apply the same treatment to the **local** video preview (your own small corner video) when you turn your own camera off, for consistency.

## Technical constraints
- Reuse the existing avatar/profile-picture rendering pattern already used elsewhere in the app (same fallback-to-default-avatar behavior if the user has no profile picture set).
- Don't affect voice-only calls — this only applies to the video-call UI.
- Keep the change scoped to `CallModal.jsx` and the small `call:camera-toggle` signaling addition — don't modify unrelated calling logic (offer/answer/ICE handling should be untouched).

## Deliverable format
1. Frontend changes: updated `useCallStore.js` (camera-state tracking), updated `CallModal.jsx` (conditional avatar/video rendering), the `call:camera-toggle` socket event addition (backend: just a relay in `lib/socket.js`, same pattern as the other call events).
2. Manual test steps: start a video call between two test accounts, turn off camera on one side, confirm the other side immediately sees that user's profile picture instead of a blank box, confirm audio still works, confirm turning the camera back on restores the video.
