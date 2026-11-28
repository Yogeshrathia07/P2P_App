# SyncBoard — Decentralised P2P Study Room & Whiteboard

## 1. Team Members & Contributions
* **Member 1 (Name - SAP ID):** Initialized repository, built WebRTC PeerJS connection logic and STUN configuration.
* **Member 2 (Name - SAP ID):** Developed HTML5 Canvas whiteboard drawing engine, coordinate scaling, and color/brush controls.
* **Member 3 (Name - SAP ID):** Implemented late-joiner history synchronization (`SYNC_HISTORY`) and `localStorage` persistence.
* **Member 4 (Name - SAP ID):** Built live chat module, duplicate message deduplication (`seenIds`), XSS input sanitization, and UI styling.

## 2. Project Overview & Live Link
**Live Application:** `https://<username>.github.io/P2P_App/submissions/<group-name>/`

SyncBoard is a peer-to-peer collaborative study room built with WebRTC. Multiple students can draw diagrams on a shared whiteboard and exchange study notes in real time without any central server or database storing their data.

### How to Use
1. Open the live link on two different devices (e.g., laptop and smartphone).
2. Copy **Your ID** from Device A.
3. Paste it into the **Enter Peer ID to join...** field on Device B and click **Connect**.
4. Draw on the canvas or send chat messages—all updates sync directly peer-to-peer.

### Screenshots
*(Add 2 screenshots here showing two devices connected and syncing whiteboard + chat before opening your Pull Request)*

## 3. Libraries & Services Used
* **PeerJS (`v1.5.4`):** Simplifies WebRTC DataChannel signaling and peer connections.
* **Google & Twilio Public STUN Servers:** `stun:stun.l.google.com:19302` and `stun:global.stun.twilio.com:3478` for NAT traversal across networks.

## 4. Decentralised Problems Solved (Section 3)
1. **Late joiners see no history (#1):** When a new peer establishes an open WebRTC connection, existing peers automatically transmit a `SYNC_HISTORY` payload containing all saved canvas strokes and chat messages.
2. **Data lost on refresh (#2):** Every drawn stroke and sent message is serialized to the browser's `localStorage` (`syncboard_state`) and restored automatically upon page reload.
3. **Duplicate messages (#4):** Each stroke and chat packet is stamped with a globally unique `crypto.randomUUID()`. Receivers maintain an in-memory `Set` (`seenIds`) and drop any packet whose ID has already been processed.
4. **Malicious input (#9):** All incoming packets undergo schema/type validation, string lengths are capped, and chat messages are rendered strictly via `document.createTextNode()` and `textContent` rather than `innerHTML` to eliminate Cross-Site Scripting (XSS) vulnerabilities.

## 5. Five Real Problems Faced During Development

### Problem 1: Canvas drawing coordinates were misaligned across different screen sizes
* **Why it happened:** A smartphone screen has a narrower CSS width than a desktop monitor, so raw mouse/touch `clientX` and `clientY` pixels did not match the internal `750x480` canvas coordinate space.
* **What we tried:** We initially passed raw `e.offsetX` and `e.offsetY` values directly over WebRTC, which caused drawings from phones to appear compressed in the top-left corner on laptops.
* **Final solution:** Created a `getCoords(e)` helper function that normalizes pointer coordinates by multiplying `(clientX - rect.left)` by `(canvas.width / rect.width)`.

### Problem 2: Touch gestures on mobile scrolled the page instead of drawing
* **Why it happened:** Mobile browsers interpret vertical finger drags on a `<canvas>` element as page-scroll gestures by default.
* **What we tried:** Added `e.preventDefault()` inside `touchmove` listeners, which threw passive event listener warnings in Chrome DevTools.
* **Final solution:** Switched to unified `pointerdown`/`pointermove`/`pointerup` events and applied `touch-action: none;` in CSS on the `<canvas>` element.

### Problem 3: Infinite sync loop when two peers connected simultaneously
* **Why it happened:** When Peer A and Peer B connected, both fired `SYNC_HISTORY` and re-broadcasted received strokes, causing redundant processing.
* **What we tried:** Added a boolean `isSyncing` flag, which failed when a third peer joined mid-session.
* **Final solution:** Implemented the `seenIds` `Set` tracking every `crypto.randomUUID()` so already-applied strokes and messages are skipped immediately without re-broadcasting.

### Problem 4: XSS script injection in the chat box
* **Why it happened:** Our initial prototype appended chat messages using `chatBox.innerHTML += ...`, allowing a peer to send `<img src=x onerror=alert(1)>` and execute JavaScript on other peers' browsers.
* **What we tried:** Attempted a regex filter to strip `<` and `>` characters, which broke legitimate math expressions like `x < y` in study notes.
* **Final solution:** Replaced `innerHTML` with DOM node creation (`document.createElement` + `textContent` / `createTextNode`), rendering all characters safely as literal text.

### Problem 5: Peer connection failures across different Wi-Fi/mobile networks
* **Why it happened:** Default PeerJS signaling alone struggled to traverse symmetric NAT routers when testing between college Wi-Fi and mobile hotspot data.
* **What we tried:** Tested direct local IP signaling, which only worked when both devices were on the exact same router.
* **Final solution:** Explicitly configured multiple reliable public STUN servers (`stun.l.google.com:19302` and `global.stun.twilio.com:3478`) in the `Peer` constructor's `iceServers` array.
