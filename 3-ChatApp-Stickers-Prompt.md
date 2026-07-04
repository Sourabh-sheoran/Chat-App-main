# ChatApp — Feature: Stickers

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. Implement **only this one feature**: sending and receiving stickers in chat.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend.
- Relevant existing files: `backend/src/models/message.model.js`, `backend/src/controllers/message.controller.js`, `frontend/src/components/MessageInput.jsx`, `frontend/src/components/ChatContainer.jsx`.
- Assumes the **connection/privacy system** already exists — stickers should only be sendable between accepted connections, same rule as text/image messages.

## What to build

### Backend
- Extend `message.model.js` with a `messageType` field: `enum ["text", "image", "sticker"], default: "text"`. Add a `stickerId` field (string) used when `messageType` is `"sticker"`.
- Update `sendMessage` in `message.controller.js` to accept and store `messageType` and `stickerId`, while keeping all existing text/image message behavior unchanged (default to `"text"` when not specified, for backward compatibility with existing messages in the database).
- No new backend model is needed for the sticker pack itself — use a static sticker set (simpler and free), see frontend section.

### Frontend
- Add a static sticker pack: put sticker image files (PNG/WebP, ideally from a free/open-license pack) in `frontend/public/stickers/`, and a small JSON manifest (`frontend/src/data/stickers.json`) listing `{ id, url, category }` for each sticker.
- Add a sticker-picker button (smiley/sticker icon) in `MessageInput.jsx` that opens a popover/grid showing all available stickers, optionally grouped by category with category tabs.
- Clicking a sticker sends it immediately as a message (`messageType: "sticker"`, `stickerId`) via the existing send-message flow (both API call and Socket.IO real-time delivery), then closes the picker.
- In `ChatContainer.jsx`, render sticker messages distinctly from text/image messages: larger size (e.g. 120-150px), no chat-bubble background/border around it — just the sticker image with the timestamp below, similar to how WhatsApp/Telegram render stickers.

## Technical constraints
- Existing text and image messages must continue to work exactly as before — this is an additive change.
- Reuse the existing Zustand `useChatStore.js` and Socket.IO message-sending pattern rather than creating a parallel system.
- Stickers must respect the connection/privacy rules already enforced for messaging (server-side check, not just UI).
- Tailwind + DaisyUI styling, consistent with the rest of the app.
- Mobile-responsive sticker picker (should not overflow the screen on small devices).

## Deliverable format
1. Backend changes: updated `message.model.js`, updated `sendMessage` controller logic.
2. Frontend changes: sticker assets + manifest, sticker-picker component, updated `MessageInput.jsx` and `ChatContainer.jsx`.
3. Manual test steps (send a sticker between two connected test accounts, confirm it renders correctly for both sender and receiver in real time).
4. Any new dependencies added, if any.
