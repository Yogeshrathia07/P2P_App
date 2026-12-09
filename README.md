# Conva: peer-to-peer chat rooms

> Fill in everything in **[square brackets]** before you submit.

## Group and members

| Name | SAP ID | GitHub | What I did |
|------|--------|--------|------------|
| Aditya Pal | 590021935 | [Cat-coder77](https://github.com/Cat-coder77) | Idea, design, WebRTC networking, history sync, ordering, validation, README |

Group name: **aditya-conva** (solo group: Aditya Pal is the only member)

## What the app does

Conva is a Twitch-style chat room that runs entirely in the browser. People who enter the same room code are connected directly to each other with WebRTC. **No server stores or forwards any message.**

**Live link:** https://cat-coder77.github.io/P2P_App/submissions/aditya-conva/

### How to use it

1. Open the live link on device A, type a display name and click **Create a new room**.
2. Click **Copy invite link** and open it on device B (a phone, a second laptop, or another browser).
3. Enter a name and click **Join**. Both devices now show "2 people connected".
4. Chat. Refresh a tab, or join late with a third device, and the history comes back.

### Screenshots

![Join screen](screenshots/join.png)
![Chat room](screenshots/room.png)

## Libraries and services used

- [PeerJS 1.5.4](https://peerjs.com/) (MIT), a wrapper around the browser WebRTC API, loaded from jsDelivr.
- **PeerJS public cloud server**: used *only* for the first handshake (signalling) so two browsers can find each other. It never sees message content.
- **Google public STUN server** (default in PeerJS): helps browsers discover their public address.
- GitHub Pages for hosting.

## Problems from section 3 that we solved

| # | Problem | How it is solved (`app.js`) |
|---|---------|-----------------------------|
| 1 | Late joiners see no history | When two peers connect, each sends its stored messages to the other in a `hello` packet, and both merge them. |
| 2 | Data lost on refresh | Messages are saved to `localStorage` (last 300) and loaded when the room opens. |
| 3 | Wrong order | Every message carries a Lamport clock value (`lc`). Peers update their clock to `max(own, received) + 1` and sort by `lc`, then by message id, so everyone sees the same order even when device clocks differ. |
| 4 | Duplicate messages | Every message has a unique `crypto.randomUUID()` id. A message whose id is already stored is ignored, so history sync and reconnects never duplicate it. |
| 9 | Malicious input | Messages are shown with `textContent` (never `innerHTML`), so HTML or script is displayed as plain text. Every incoming packet is checked for type and size (500 characters per message, 20 per name, 300 history items, 20 peers). |
| 11 | Strangers in the room | Room codes are 8 random characters from `crypto.getRandomValues`, so they cannot be guessed. |

## How it works

- The first person to open a room code registers the id `conva-<code>` and becomes the entry point.
- Everyone else connects to that id. The entry point replies with the list of other peers, and the newcomer connects to each of them, forming a full mesh.
- Messages are sent to all connected peers. If the entry point leaves, the others stay connected to each other.

## Problems we actually faced

> **Important:** this section must describe what *you* really went through. The entries below are the real technical issues this design has to handle. Check each one against your own experience, test it, and rewrite it in your own words with what you really tried. Delete anything that did not happen to you.

1. **Both peers tried to connect to each other, giving two connections.**
   *Why:* when a newcomer got the peer list it dialled everyone, and those peers also dialled the newcomer.
   *Tried:* [what you tried].
   *Solution:* in the `open` handler, if a connection to that peer already exists the new one is closed.

2. **Messages appeared in a different order on each device.**
   *Why:* device clocks are not the same and two people can send at the same moment, so timestamps are unreliable.
   *Tried:* sorting by `Date.now()` [confirm you tried this].
   *Solution:* Lamport logical clock plus message id as a tie-breaker.

3. **Messages duplicated after a new peer joined.**
   *Why:* history is sent by every peer the newcomer connects to, so the same message arrives several times.
   *Tried:* [what you tried].
   *Solution:* unique ids and a `Map` keyed by id.

4. **The second person could not claim the room id.**
   *Why:* PeerJS gives an `unavailable-id` error when the id is already registered.
   *Tried:* [what you tried].
   *Solution:* catch that error, destroy the failed peer, and start again as a normal peer that connects to the existing entry point.

5. **Script injected through a chat message.**
   *Why:* using `innerHTML` to display text lets a peer send `<img onerror=...>`.
   *Tried:* [what you tried].
   *Solution:* build elements with `textContent` and validate every packet.

6. **[Add your own, for example: peers could not connect on college Wi-Fi.]**
   *Why:* [reason].
   *Tried:* [what you tried].
   *Solution:* [your solution, or "not solved: would need a TURN server"].

## Known limitations

- Peers behind strict firewalls may not connect, because only STUN is used and there is no TURN relay (problem #5 is not solved).
- History is only available from peers that are online or from your own browser storage.
- Names are not verified, so anyone can type any name (problem #8 is not solved).

## Folder contents

```
index.html   page structure
style.css    Twitch-style theme
app.js       networking, ordering, storage, validation
README.md    this file
```
