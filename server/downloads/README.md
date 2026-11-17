# App downloads

Place installer files in this folder using these exact names:

| Platform | Filename | Endpoint |
|----------|----------|----------|
| Android  | `client/public/app-release.apk` | `GET /api/downloads/android` |
| iOS      | `ds-laundrymanagementsystem.ipa` | `GET /api/downloads/ios` |
| Desktop  | `ds-laundrymanagementsystem.exe` | `GET /api/downloads/desktop` |

List availability: `GET /api/downloads`

To change filenames, edit `server/config/downloads.js`.

Binary files in this folder are gitignored — add them on your server or deployment image.
