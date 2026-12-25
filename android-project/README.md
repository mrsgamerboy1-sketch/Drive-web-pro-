# DriveWeb Pro — Android Studio Project

A complete Clean Architecture Android app written in Kotlin and Jetpack Compose (Material 3) with:
- **MainActivity**: Phone web browser with hardened WebView & strict SSL validation
- **RearStereoActivity**: Landscape passenger display activity with YouTube/HTML5 fullscreen video & Browser mode
- **DriveWebCarAppService**: Official Android Auto template service (`ListTemplate`, `PaneTemplate`)
- **DriveWebMediaService**: Official Android Auto Media3 audio playback service

## Option A: Build an APK Without Android Studio (GitHub Actions)
1. Unzip this folder and upload all files (including `.github/workflows/build-apk.yml`) to a new GitHub repository.
2. Open the **Actions** tab on GitHub and select **Build Android APK**.
3. Wait ~3 minutes for the build to finish, then download **DriveWebPro-debug-apk** from **Artifacts**.

## Option B: Build Locally in Android Studio
1. Unzip this folder and open it in **Android Studio**.
2. Wait for Gradle sync (`settings.gradle.kts`, `gradle.properties`, and `gradle/libs.versions.toml` are included).
3. Click **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.

## Testing Android Auto
1. Enable Developer Options inside the **Android Auto** app on your phone.
2. Run Google's **Desktop Head Unit (DHU)** from Android Studio SDK (`extras/google/auto/desktop-head-unit`).
3. Verify `DriveWebCarAppService` templates and `DriveWebMediaService` audio playback.

## Google Play Policy & Safety Note
Google prohibits arbitrary WebView browsing and unrestricted video playback on front Android Auto dashboards while driving. Keep video strictly on rear-seat passenger displays (`RearStereoActivity`) or parked devices.

## Secure Release Signing
Export environment variables locally — never commit keystores or passwords:
- `DRIVEWEB_KEYSTORE_PATH`
- `DRIVEWEB_STORE_PASSWORD`
- `DRIVEWEB_KEY_ALIAS`
- `DRIVEWEB_KEY_PASSWORD`
