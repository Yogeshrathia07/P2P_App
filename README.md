# PeerStudy — Decentralised P2P Study Room

A browser-based study room where two students can exchange messages and files directly using WebRTC DataChannels. The application is static and can be hosted on GitHub Pages. No application server or database stores or forwards chat content.

## Live demo

After enabling GitHub Pages, add your deployed URL here:

`https://<your-github-username>.github.io/P2P_App/submissions/PeerStudy/`

## Team

| Member | SAP ID | Contribution |
|---|---|---|
| Member 1 — replace with name | Replace | UI and frontend |
| Member 2 — replace with name | Replace | WebRTC connection and signalling |
| Member 3 — replace with name | Replace | Messaging, history and data handling |
| Member 4 — replace with name | Replace | Testing, documentation and integration |

Update this table with the actual four group members and their real contributions. Each member must make commits from their own GitHub account.

## What it does

PeerStudy creates a direct browser-to-browser data channel. One participant creates an offer code and shares it with the other participant. The second participant pastes the offer, creates an answer code and returns it. The first participant pastes the answer. Once the WebRTC connection opens, chat messages and file chunks travel over the peer data channel.

### How to use

1. Open the deployed GitHub Pages URL on two devices. Use a current browser and keep both tabs open while connecting.
2. On device A, enter a display name and click **Create room**.
3. Copy the offer code and send it to device B using a separate channel (for example, a message or email).
4. On device B, enter a name, click **Join a room**, paste the offer code and click **Create answer**.
5. Copy the answer code from device B and send it back to device A.
6. On device A, paste the answer code and click **Continue**.
7. When the status changes to connected, send messages or attach a file (up to 5 MB).

The offer/answer exchange is a manual signalling step. The app does not have a signalling server. The public STUN services help peers discover network paths; they do not carry chat messages or files. Some restrictive networks may still prevent a direct connection because this version does not include a TURN relay.

## Problems addressed from the assignment

1. **Late joiners see no history:** When the data channel opens, each peer sends its most recent locally stored messages to the other peer. Incoming history is merged by message ID.
2. **Data lost on refresh:** Chat messages are saved in browser LocalStorage and loaded again after refresh. Storage is local to each device; it is not a shared cloud backup.
3. **Messages in the wrong order:** Each message carries a Lamport-style logical clock. Messages are sorted by that clock, with the message ID as a deterministic tie-breaker. This avoids relying only on device wall-clock time.
4. **Duplicate messages:** Each message has a unique ID. A received message whose ID already exists is ignored.
5. **Malicious input:** Incoming message text is length-limited and inserted using `textContent`, not interpreted as HTML. Incoming file metadata and sizes are validated, and files are capped at 5 MB.

## Libraries and services

- WebRTC `RTCPeerConnection` and `RTCDataChannel` — browser-native APIs.
- Google public STUN: `stun:stun.l.google.com:19302`.
- Cloudflare public STUN: `stun:stun.cloudflare.com:3478`.
- Google Fonts: DM Sans and Space Grotesk (visual typography only).
- No application backend, database, framework, or message relay.

## Five development/testing issues and solutions

These are suggested documentation entries based on the implementation. Replace or edit them so they truthfully describe the problems your group actually encountered and the tests you performed.

1. **Two browsers could not discover each other automatically.** WebRTC needs a signalling exchange before a peer connection can be established. We used a manual offer/answer copy-and-paste flow, avoiding a central signalling server.
2. **The connection code was incomplete before ICE gathering finished.** The local description can be created before ICE candidates are collected. We wait for `iceGatheringState` to become `complete` before displaying the code.
3. **Refreshing the page removed the in-memory conversation.** We added LocalStorage persistence and reload the saved message list when the app starts.
4. **History synchronisation could re-add existing messages.** We added stable message IDs and ignore IDs that already exist in the local history.
5. **Large file transfers could create oversized data-channel messages.** We split files into 16 KB chunks and enforce a 5 MB file-size limit.

## Important limitations

- The app is designed for a one-to-one connection, not a large group mesh.
- Manual signalling codes must be exchanged out-of-band. They are not a room password or a user identity verification mechanism.
- STUN does not guarantee connectivity on every campus or office network. A TURN service would improve connectivity but would relay data through that service.
- LocalStorage history belongs to the browser/device. It is not encrypted at rest by this app and is not a guarantee that an offline device has every message.
- File sharing is intended for small study files (maximum 5 MB).
- The app should be served over HTTPS. GitHub Pages provides HTTPS.

## Run locally

You can open `index.html` in a modern browser for UI inspection. For WebRTC testing, serve the folder from localhost or use the GitHub Pages HTTPS URL. Connect two separate browser profiles or devices.

## Credits

Built for the UPES group assignment: **Build a Decentralised (Peer-to-Peer) Web Application**. WebRTC is a browser platform technology; STUN services and Google Fonts are credited above.
