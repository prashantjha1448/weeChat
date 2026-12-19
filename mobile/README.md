# Wizz-Me Mobile (Flutter · Android)

Native Android application for **Wizz-Me**, connected to the existing Wizz-Me Node.js + Express + Socket.IO + WebRTC backend.

## Features
- **Auth & 18+ Compliance:** Sign In (email, username, or 10-digit mobile), **Continue with Google / Sign up with Google**, Sign Up with mandatory 18+ DOB & Terms/Privacy check, Email OTP verification, and Age Consent gate.
- **Home & Navigation:** `Home`, `Random` (Globe icon), `Rooms`, `Messages`, `Profile`, plus Settings & Safety Center.
- **Random 1:1 WebRTC Video:** Camera/mic permissions, live preview, Minimize/Maximize, circular Mic & Camera toggles, camera switch, dark-green `Start matching` CTA, live P2P video call, in-call chat, `Next`, `End`, `Report`, and `Block`.
- **Group Rooms:** Active rooms directory, Create public/private rooms, passcode join, live room chat, audio/video controls.
- **Profile & Settings:** Avatar upload, unique 10-digit Mobile Number alongside Email, Social Media links (WhatsApp, Facebook, Instagram, X), Match Preferences (multi-language support), Blocked Users, My Reports, Support Tickets, Legal/CSAE links, Logout all devices, and Delete Account.

## Local Development (Android Emulator)
Start your local backend (`port 3002`), then run:
```bash
cd mobile
flutter pub get
flutter run --dart-define=USE_LOCAL_API=true
```
(Or specify a custom LAN IP for physical USB device testing: `--dart-define=API_HOST=http://<YOUR_MAC_IP>:3002`.)

## Google Sign-In Setup (Android)
1. In Google Cloud Console (`APIs & Services -> Credentials`, same project as your Web Client ID `688354520370-361b7iokn0jsar81er54lrvt6lmd4v56.apps.googleusercontent.com`), create an **OAuth client ID** -> **Application type: Android**:
   - **Package name:** `app.weechat.weechat_mobile`
   - **SHA-1 certificate fingerprint** (for local debug/test APKs):
     ```bash
     keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA1
     ```
   - Also add your **Release Upload Keystore SHA-1** (and Google Play App Signing SHA-1 from Play Console -> App integrity) before publishing.

## Play Store Release Build (`.aab`)
1. Generate an upload keystore (one-time, keep safe & NEVER commit to Git):
   ```bash
   keytool -genkey -v -keystore ~/weechat-upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
2. Create `mobile/android/key.properties` (gitignored):
   ```properties
   storePassword=<YOUR_STORE_PASSWORD>
   keyPassword=<YOUR_KEY_PASSWORD>
   keyAlias=upload
   storeFile=/Users/prashantjha/weechat-upload-keystore.jks
   ```
3. Build signed Android App Bundle for Google Play Console:
   ```bash
   flutter build appbundle --release
   ```
   Output: `build/app/outputs/bundle/release/app-release.aab`
