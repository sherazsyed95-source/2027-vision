# Building the Android APK for 2027 Vision

This app now uses **Fingerprint-Only Vault + Google Apps Script Bridge** by default, which means:
- **Zero Google Sign-In errors** inside the APK
- **Zero SHA-1 fingerprint** or **`google-services.json`** setup needed
- **Real native Android fingerprint unlock** (`@capgo/capacitor-native-biometric@7`) + backup passcode
- **Real two-way Google Sheets sync** running directly as `iamarifabatool@gmail.com`

---

## Option A: Build the APK Automatically with GitHub Actions (No Android Studio Needed!)

1. Download the `.zip` of this project and unzip it.
2. Create a new repository on GitHub and upload all the unzipped files (make sure the hidden `.github/workflows/build-android-apk.yml` folder/file is included!).
3. Open your GitHub repository → click the **Actions** tab → select **Build Android APK** → click **Run workflow** (or push to `main`).
4. Wait ~3–5 minutes for the green checkmark.
5. Click the finished workflow run → scroll to **Artifacts** → download **`2027-vision-apk`**.
6. Unzip it on your phone, tap **`app-debug.apk`**, allow *Install unknown apps*, and open **2027 Vision**!
7. On first launch, tap **Enable Fingerprint Lock**, then paste your Google Apps Script Web App URL (one-time setup inside your Google Sheet via **Extensions → Apps Script**).

---

## Option B: Fastest Zero-Code APK via PWABuilder

1. Publish this app in AI Studio to get your live HTTPS URL.
2. Go to [https://www.pwabuilder.com](https://www.pwabuilder.com), paste your published URL, and click **Start**.
3. Go to **Package for Stores → Android → Generate Package** and download the `.apk`.

---

## Option C: Build Locally with Android Studio

```bash
npm install --legacy-peer-deps
npm run build
npm install --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7 @capgo/capacitor-native-biometric@7
npx cap add android
npx cap sync android
npx cap open android
```

Then in Android Studio click **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Output file: `android/app/build/outputs/apk/debug/app-debug.apk`.
