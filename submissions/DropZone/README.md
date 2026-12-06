# DropZone – Direct File Sharing

**A peer-to-peer file-sharing web application**

## 1. Project Overview

DropZone is a browser-based file-sharing application designed to let users share files directly between devices using peer-to-peer communication.

Unlike traditional file-sharing platforms that upload files to cloud storage, DropZone aims to transfer files directly between connected users through WebRTC. This reduces dependence on centralized file storage and gives users a simple way to share files through a room-based interface.

## 2. Developer Details

| Field | Details |
|---|---|
| Developer | Mrinalini Sharma |
| SAP ID | 590023457 |
| Project Name | DropZone – Direct File Sharing |

## 3. Technologies Used

- **HTML5** – Structure of the application.
- **CSS3** – Styling, responsive layout and user interface.
- **JavaScript** – Application logic and interactions.
- **WebRTC** – Peer-to-peer communication.
- **Trystero** – Peer discovery and WebRTC connection setup.
- **Git and GitHub** – Version control and project hosting.
- **GitHub Pages** – Deployment of the application.

## 4. Live Application

**Live Link:**  
https://mrinalini2202.github.io/P2P_App/submissions/DropZone/

## 5. Features

- Clean, simple and responsive interface.
- Create a room for file sharing.
- Join an existing room using a room ID.
- Select files through the file picker or drag-and-drop area.
- Room-based peer discovery using Trystero.
- Peer-to-peer file transfer functionality.

**Testing status:** File transfer has been tested successfully between two browser tabs on the same device. Cross-device connection is still being investigated and has not yet been verified successfully.

## 6. How to Use

1. Open the DropZone application.
2. Create a room to start a sharing session.
3. Share the generated room ID with the other user.
4. The other user enters the room ID and joins the room.
5. Once the peers connect, select or drag and drop the files you want to share.
6. The receiving user can download the transferred file.

*The complete workflow depends on a successful peer connection.*

## 7. Problems Addressed

The project explores solutions to the following problems:

1. **Dependence on cloud storage:** DropZone uses a peer-to-peer approach instead of relying on a central cloud file-storage service.
2. **Difficulty sharing files between users:** Room IDs provide a simple way for users to find and join a sharing session.
3. **Privacy during file sharing:** The application is designed around direct peer communication rather than uploading files to a central storage server.
4. **Complicated file-sharing workflows:** A simple interface with room creation, room joining and file selection makes the process easier to follow.

## 8. Development Challenges

The following challenges were encountered during development:

### Challenge 1: Establishing peer connections
- **Problem:** Connecting two users through WebRTC required a peer-discovery and signaling mechanism.
- **Attempts:** Trystero was integrated to handle room-based peer discovery and connection setup.
- **Current status:** Communication works between two browser tabs on the same device. Cross-device connectivity remains under investigation.

### Challenge 2: Relay connection failures
- **Problem:** Some public relay connections returned errors, including rate-limit and server errors.
- **Attempts:** Relay-related console messages were examined and the connection configuration was reviewed.
- **Current status:** The cross-device connection issue has not yet been fully resolved.

### Challenge 3: Integrating JavaScript modules
- **Problem:** The application uses an external JavaScript module for Trystero, which requires the correct browser module-loading setup.
- **Solution:** The application script was configured using `type="module"`.

### Challenge 4: Deploying the application on GitHub Pages
- **Problem:** The application needed to be hosted from its project folder inside the repository.
- **Solution:** GitHub Pages was configured to deploy from the `main` branch, and the application was made accessible through its project-folder URL.

### Challenge 5: Testing room-based communication
- **Problem:** It was necessary to verify that two separate users could join the same room and communicate.
- **Attempts:** The application was tested using separate browser tabs and then on different devices.
- **Current status:** Same-device browser-tab testing was successful. Further cross-device testing is required.

## 9. Limitations and Future Improvements

- Resolve cross-device peer discovery and connection issues.
- Improve transfer progress visibility.
- Add support for reliable large-file transfers.
- Explore transfer recovery if a connection is interrupted.
- Improve room security with optional passwords.
- Test the application across different networks and browsers.

## 10. Conclusion

DropZone explores how WebRTC can be used to build a decentralized file-sharing application without depending on centralized file storage. The project demonstrates room-based peer discovery and file transfer between browser tabs. Further development and testing are needed to make cross-device sharing reliable.

---

**Project:** DropZone – Direct File Sharing  
**Developer:** Mrinalini Sharma  
**SAP ID:** 590023457
