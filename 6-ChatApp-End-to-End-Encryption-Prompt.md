# ChatApp — Feature: End-to-End Encryption (E2EE)

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. Implement **only this one feature**, and only after every other feature (search, profile image, stickers, stories, calling) is already working and tested — this touches the core message pipeline and should be done last.

## Read this before starting: what E2EE actually means here
True end-to-end encryption means your **server and database never see plaintext message content** — only the two people in the conversation can read it. This is a real architectural shift, not a small add-on, and it comes with trade-offs you should decide on knowingly before telling the agent to proceed:

- **You lose server-side message search** (can't run a MongoDB text search on encrypted content).
- **You lose the ability to moderate or support-debug message content** — if a user reports abuse or needs help, you literally cannot read their messages, even as the app owner.
- **Key loss = message loss.** If a user loses their device/browser storage without a backup, their message history is unrecoverable by design. You need a deliberate key-backup approach (e.g., an encrypted key backup unlocked by a recovery passphrase the user saves themselves).
- **Never let the agent invent its own cryptography.** Custom/home-rolled AES or RSA logic is a common source of real vulnerabilities. Use an established, audited library:
  - **`libsodium` / `libsodium-wrappers`** (simpler, widely used, good for a 1:1 Diffie-Hellman + symmetric encryption setup), or
  - **`libsignal` (Signal Protocol)** (more complex, but is the actual protocol WhatsApp/Signal use, with proper forward secrecy via the Double Ratchet algorithm).
  For a first implementation, `libsodium` with a per-conversation shared key derived via X25519 key exchange is a reasonable, achievable scope. Full Signal Protocol (with per-message ratcheting) is significantly more work — flag this choice explicitly and let the human decide which to pursue.

**If your actual goal is simpler** — "stop messages from sitting as readable plaintext in the database, in case the database is ever breached" rather than "the server operator himself can never read them" — a much simpler alternative is **encryption at rest**: encrypt the `text` field with a server-held key before saving to MongoDB, decrypt on read. This does NOT protect against a compromised server/backend code, but it's dramatically simpler and has none of the key-loss/search/moderation trade-offs above. Confirm which of the two you actually want before building; this brief specifies true E2EE.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Zustand frontend.
- Relevant existing files: `backend/src/models/message.model.js`, `backend/src/controllers/message.controller.js`, `frontend/src/store/useChatStore.js`.

## What to build (true E2EE, libsodium-based approach)

### Key generation & storage
- On signup (or first login), generate an X25519 keypair **client-side** (in the browser, using `libsodium-wrappers`). The **private key never leaves the device** — store it in browser storage (IndexedDB, not localStorage, for slightly better isolation) or prompt the user to save a recovery phrase that can regenerate/decrypt it.
- Send only the **public key** to the backend; add a `publicKey` field to `user.model.js`.
- Add `GET /api/auth/public-key/:userId` so a client can fetch the other user's public key before encrypting a message to them.

### Encrypting messages
- When User A sends a message to User B: derive a shared secret client-side from A's private key + B's public key (X25519), use it to symmetrically encrypt the message text (e.g. `crypto_secretbox` from libsodium) before sending it to the backend.
- The backend stores only the **ciphertext** (plus a nonce, required for decryption) in `message.model.js` — update the schema: `text` becomes `cipherText: String`, add `nonce: String`. The backend never has the key and cannot decrypt.
- On the receiving end, the client fetches the message, derives the same shared secret (B's private key + A's public key), and decrypts locally before displaying it.

### What stays unencrypted (and why)
- Message metadata needed for the app to function (senderId, receiverId, timestamps, messageType) stays in plaintext in MongoDB — only the message **content** is encrypted. State this explicitly in your summary so it's clear what is and isn't protected.
- Images sent via Cloudinary: encrypting media end-to-end is significantly more involved (would require encrypting the file client-side before upload and decrypting after download, plus key handling for that specific file). Treat this as a stretch goal — implement text-message E2EE fully and solidly first, and explicitly flag whether image encryption was included or left as a follow-up.

### Backward compatibility
- Existing plaintext messages already in the database will not have `cipherText`/`nonce` — decide and state clearly how the frontend should handle displaying old messages (e.g. a one-time note "messages before this update are unencrypted" or a migration script, your call, but don't silently break old message history).

## Technical constraints
- Use `libsodium-wrappers` (or `libsignal` if explicitly chosen instead) — no custom crypto.
- All encryption/decryption happens **client-side only** — the backend must never receive, log, or have access to a private key or plaintext message content at any point in the flow.
- Reuse the existing Socket.IO real-time delivery flow — it now just carries ciphertext instead of plaintext.
- Double-check no plaintext is accidentally logged server-side (e.g. in `console.log` debugging statements) during development — a common way E2EE gets silently broken.

## Deliverable format
1. A short written explanation (before code) of exactly what is and isn't protected by this implementation, so expectations are clear.
2. Backend changes: `user.model.js` (publicKey field), `message.model.js` (cipherText/nonce), public-key-fetch route.
3. Frontend changes: key generation on signup, key storage approach, encrypt-before-send and decrypt-after-receive logic in `useChatStore.js` / message-sending components.
4. Manual test steps (send a message between two test accounts, confirm it decrypts correctly on both ends, then directly inspect the MongoDB document for that message and confirm the `text` field is not human-readable).
5. Explicit list of what was left out of scope (e.g. image encryption, key backup/recovery UI) if not fully implemented.
