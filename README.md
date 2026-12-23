# Onset Music

Synced lyrics on your desktop, behind every window. For Mac (Intel and Apple silicon, macOS 13 or later) and Windows 10 and 11.

## Change the name

Edit `brand.json`. The app, its installers, its menus and the website all read the name from there. If you rename the repository, nothing needs editing: the builds pick up the new address.

Keep `id` the same once people have installed the app. Changing it makes updates and permissions start over.

## Release a new version

1. Raise `version` in `package.json`.
2. Push to `main`.

GitHub builds the app, runs the shared checks and the Windows tests, and publishes the release if they pass. The Mac version is built but not tested automatically: try it yourself, or run "Build and release" by hand from the Actions page to test it on both kinds of Mac. Installed apps then update themselves.

## Work on it

```
npm install
npm run demo     # runs the app with a built-in song
npm test         # checks lyrics, timing, settings and versions
npm run stress   # draws awkward songs in every style and looks for leaks (needs playwright)
npm run site     # builds the website into site-dist
```

- `src/stage` draws the lyrics. Each style is one file in `src/stage/styles`.
- `src/main` finds the song and its lyrics, places the window and installs updates.
- `src/panel` is the settings window.
- `scripts/pictures.js` redraws the icons and style pictures.

## Signing

The app isn't signed with a paid certificate, so both systems show a warning the first time it is opened. The Mac app is built on Linux by `scripts/mac/build.sh`, which can only sign it without a certificate. To remove the warning on Mac, change the `mac` job to run `npm run dist -- --mac` on a `macos` machine and pass it these repository secrets from an Apple Developer account: `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`. Updates are checked against the checksum GitHub publishes for each file.

## Credits

Lyrics come from [LRCLIB](https://lrclib.net). Built with Electron and three.js (MIT). The Inter typeface is used under the SIL Open Font License. Not affiliated with Apple, Spotify or Microsoft.
