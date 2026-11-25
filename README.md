# SendMe

**Connect your Android phone to your Linux desktop.**

SendMe is an open-source project that connects Android devices to Linux desktops over a local network.

It brings essential phone features directly to your desktop, allowing you to transfer files, manage SMS messages, view call history, access your phone's camera, and receive notifications without constantly switching between devices.

---

## Features

### Device Connectivity
- Automatic device discovery on the local network.
- Device pairing and connection management.
- Communication between Android and Linux over TCP.

### File Transfer
- Send files from Linux to Android.
- Receive files from Android on Linux.

### SMS
- Browse SMS conversations and messages.
- Send SMS messages directly from Linux.
- Receive desktop notifications for incoming SMS.

### Phone Calls
- View phone call history from your desktop.

### Camera
- Live camera streaming from Android to Linux.
- Capture photos remotely.
- Switch between front and rear cameras.

### Notifications
- Desktop notifications for incoming SMS messages.
- Notifications when files are received.

---

## Screenshots

Screenshots of the application will be added here.

<!-- Add screenshots to the screenshots/ directory -->

---

## How It Works

SendMe connects your Android phone and Linux desktop through your local network.

The Linux application acts as a TCP client, while the Android application provides the TCP server and handles Android-specific functionality.

```text
       Android Device
             |
      SendMe Android App
             |
         TCP Server
             |
       Local Network
             |
         TCP Client
             |
       SendMe Linux App
             |
        GTK Interface
```

Device discovery and pairing establish the connection between devices. Once connected, the applications exchange commands and events to provide their features.

**No cloud service is required for local device communication.**

---

## Technology Stack

### Linux Desktop
- TypeScript
- GTK
- Libadwaita
- GJS
- Node.js / npm

### Android
- Kotlin
- Android SDK
- Kotlin Coroutines
- TCP Socket Communication

---

## Installation

### Flatpak

Flatpak distribution is planned.

Official releases will be published through GitHub Releases, with Flathub distribution planned as well.

### Run From Source

You can run SendMe directly from its source code.

Requirements:
- Node.js
- npm
- GTK and Libadwaita development/runtime dependencies
- GJS

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd SendMe
```

Install dependencies:

```bash
npm install
```

Start the application:

```bash
npm start
```

---

## Android Application

The Android application is maintained in a separate repository.

[Android repository link will be added here.]

Both applications work together to provide the complete SendMe experience.

---

## Contributing

Contributions, ideas, bug reports, and feature suggestions are welcome!

You are encouraged to fork the repository, experiment with the code, and develop your own improvements.

### Contribution Workflow

1. Fork this repository.
2. Clone your fork.
3. Create a new branch for your changes.
4. Implement and test your improvements.
5. Submit a Pull Request.

All Pull Requests will be reviewed before being merged into the main branch.

**Please note:** The project maintainer has final responsibility for deciding which changes are accepted and merged into `main`.

---

## Roadmap

SendMe is actively evolving. More features and improvements are planned.

You can follow development through GitHub Issues and Discussions.

---

## License

 
SendMe is licensed under the [MIT License](LICENSE).
SendMe is open-source software licensed under the [MIT License](LICENSE).

You are free to use, copy, modify, distribute, and fork this project under the terms of the license.

See the [LICENSE](LICENSE) file for the complete license text.

---

**SendMe — Bringing your Android phone and Linux desktop together.**