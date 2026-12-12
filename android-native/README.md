# MDistro Link Android companion

This lightweight Android wrapper loads the existing MDistro Link website and adds Spotify's official Android Authentication Library. When the companion app is installed, a fan can open a campaign from Chrome in the app and authenticate through the installed Spotify app. Spotify's supported fallback remains available if the Spotify client cannot handle authentication.

## Package identity

- Android application ID: com.malpinoh.mdistrolink
- Spotify redirect URI: mdistrolink://spotify-callback/spotify
- Website: https://md.malpinohdistro.com.ng
- Spotify Auth Library: com.spotify.android:auth:5.0.0

Do not change the application ID or redirect URI after registering them with Spotify without updating the Spotify Developer Dashboard and this project.

## Build

1. Open this android-native folder in Android Studio.
2. Install Android SDK Platform 35 and JDK 17.
3. Allow Gradle sync to download Android and Spotify dependencies.
4. Run the app on an Android phone with Spotify installed.
5. From Chrome, tap Spotify pre-save. If this companion app is installed, Chrome hands the campaign URL to it. If it is not installed, Chrome returns to the browser campaign and the existing browser OAuth flow remains available.

## Spotify Developer Dashboard setup

Use the same Spotify application client ID already configured for MDistro Link. Add this exact redirect URI:

mdistrolink://spotify-callback/spotify

Register the Android package name and signing certificate fingerprint in the Spotify Developer Dashboard if requested by the dashboard. Generate fingerprints from the actual signing key used for the build. Never commit a signing keystore or passwords.

## Release

This is source code, not a signed APK or Play Store release. Create a release signing key privately, configure signing locally, test the full OAuth callback, and only then distribute the app.

## Security

- The web page creates and stores the existing nonce-bound OAuth state.
- The native app returns Spotify's authorization code and state to the existing callback page.
- The existing Supabase Edge Function remains responsible for exchanging the code and storing tokens.
- The Edge Function accepts the native redirect only when invoked from the canonical production MDistro Link origin.
