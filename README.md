# Audio Beat

*Sound Without Limits · Feel Every Beat*

Audio Beat brings local Android music and a Cloudinary catalogue into one library. Start an album on your phone, follow the lyrics line by line, or pick up the same queue in Android Auto. Every December, **Audio Beat Wrapped** turns your listening history into a personal story.

[Wrapped](#audio-beat-wrapped) · [Player and library](#player-and-library) · [Architecture](#architecture) · [Installation](#installation) · [History setup](#configure-wrapped-history) · [Cloud uploads](#cloud-music-ingestion)

## Audio Beat Wrapped

**The first official edition opens on 1 December 2027 at midnight IST.** The year on the story and the two-digit year on the Home card follow the annual cycle automatically.

| Period in India (UTC+05:30) | What happens |
| --- | --- |
| 1 January through 30 November | Plays qualify once you listen for at least 30 seconds. The playback start time determines the recording window. |
| 1 December at 12:00 AM | Wrapped opens on Home above Recently Played. December plays are excluded from the recap. |
| Through 31 December | Finish the story to move it to the profile menu below Music Trivia. You can replay it throughout December. |
| 1 January of the next year | The previous card disappears and a new recording period begins. |

The 2026 test period is excluded. Closing the story early leaves it on Home. **Done** and **Replay** on the final artist card both count as completion.

### Inside the story

Swipe up to advance or down to revisit a slide.

1. **First play** opens with the first qualifying song of the year and when you played it. A random excerpt plays when the track is available.
2. **Minutes listened** adds up eligible listening time. Your most-played song continues across the tally and minutes slides.
3. **Listening age** uses the average release year of the tracks you played, weighted by play count. It describes your music taste.
4. **Top songs** ranks up to five tracks by plays and shows the leading track for each month with listening activity.
5. **Top artists** shows how many artists you heard. Rip open the card pack to count down to your number one. Each card includes listening minutes and the artist’s most-played track. Album artwork fills in when an artist photo is unavailable.

### How listening history syncs

The app queues eligible plays locally and sends up to 100 records per request to a Netlify Function. Each record includes a play ID, song metadata, start time, listening duration and completion flag. Audio files stay in their original location.

Netlify Blobs stores annual batches under `history/<year>/<digest>` and story completion separately under `status/<year>`. Identical batch retries reuse the same key. When loading a recap, the app merges server records with pending local plays by ID and keeps the longest listening time for each play.

An offline play can sync later if its start time qualifies. Opening the recap requires a successful history read. Clearing app storage before sync can discard pending plays.

## Player and library

The launch screen pairs a centred ♫ mark with a short water ripple. The four main tabs are Home, Search, Albums and Library. Opening Settings & Privacy hides the bottom navigation until you return.

| Screen | What you can do |
| --- | --- |
| Home | Revisit Recently Played, Most Played and Top Artists. Use Settings & Privacy to hide the rotating vinyl or control automatic scrolling for artists and recent tracks. |
| Search | Find tracks across the combined catalogue and jump through alphabetical sections. |
| Albums | Tap or drag along the alphabetical index. Open an album to play its tracks, then go back to your previous scroll position. Tracks with the same album name appear together. |
| Library | Manage liked songs, playlists and local music. |
| Now Playing | Seek, like a track, check the connected audio output and open full lyrics. A thin highlight travels along the progress bar while audio buffers. |

The mini player keeps playback controls close while you browse. Both player views pick up colours from the album cover. Long titles and artist names scroll when they exceed the available width.

### Video backgrounds

Swipe left on the artwork to open the video panel and right to return to the cover. Cloud tracks offer this gesture when the catalogue includes a video. Local tracks have manual video controls. Downloaded videos can be reused on later plays.

### Lyrics

A compact card shows the opening lines in muted text. The preview stays still as playback advances. When lyrics are disabled, loading or unavailable, the card and its button stay hidden.

Tap **Show lyrics** to follow the active line, tap a line to seek, or pinch to adjust the text size from 75% to 150%. Manual scrolling pauses automatic scrolling for four seconds. A musical note marks longer instrumental passages.

### Artist images and performance

Home and Wrapped share TheAudioDB lookups. The service matches artist names, combines duplicate requests and spaces out searches. It caches successful image URLs for 30 days and missing results for seven days. Temporary network failures and rate limits trigger a cooldown.

The app separates frequent playback progress updates from screens that only need track information. Lazy artwork loading, asynchronous image decoding and cached catalogue data reduce work while browsing. Tab preloading helps reduce the delay on first opening a screen.

## Architecture

```mermaid
flowchart LR
  Local[Android media store] --> Scanner[MusicScannerPlugin] --> Player[PlayerContext]
  Cloud[Cloudinary] -->|Catalogue metadata| API[Netlify Functions]
  API -->|Songs and media URLs| Player
  Player --> UI[React screens]
  Player -->|Queue and controls| Native[Media3 / ExoPlayer]
  Cloud -->|Audio stream| Native
  Native --> Car[Android Auto and system controls]
  Player -->|Eligible plays| History[ListeningHistoryService]
  History <-->|History and completion| API
  API <--> Blobs[Netlify Blobs]
```

At startup, Audio Beat restores saved preferences and playback state, scans local media, loads the cloud catalogue and syncs the Android Auto library. Both music sources use a shared song model. Media3 receives Android content URIs for local tracks and HTTPS delivery URLs for cloud tracks.

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Lucide React
- Sonner

### Android

- Capacitor
- Kotlin
- Android Media3
- ExoPlayer
- MediaSession / MediaLibrarySession
- Android Auto integration

### Cloud and external services

- Cloudinary - songs, album artwork and optional song videos
- Netlify Functions - catalogue and listening-history APIs
- Netlify Blobs - annual play records and Wrapped completion status
- LRCLIB - time synchronized lyrics
- TheAudioDB - artist images

## Installation

Use Node.js and npm for the web UI. For the Android app, install Android Studio, the Android SDK and JDK 21. From the cloned repository, install dependencies and start Vite.

```bash
npm ci
npm run dev
```

The browser is useful for interface development. Test native music scanning, background playback, audio routing and Android Auto with the Android build.

### Configure Wrapped history

> [!WARNING]
> The current history backend is designed for a single listener. Everyone with the same bearer token can read and add to the same listening history and mark the same recap complete. Vite embeds client configuration in the built app. Keep personal builds private. Before public distribution, use authenticated sessions and separate each listener’s records and completion status on the server.

1. Deploy the history function with `@netlify/blobs` available. Set `AUDIO_BEAT_HISTORY_TOKEN` in the Netlify Functions environment to a random value of at least 32 characters.
2. Create `.env.local` beside the frontend’s `package.json`. Set the full endpoint and the matching token for your own deployment. The following template is safe to use in `.env.example`.

```env
VITE_AUDIO_BEAT_HISTORY_BASE=https://your-site.example/api/listening-history
VITE_AUDIO_BEAT_HISTORY_TOKEN=
```

3. Restart Vite after changing these values. For Android, rebuild and sync the web assets before installing the new build.

### Build and run on Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Select a device in Android Studio and run the app. Repeat the build and sync steps after frontend changes.

### History API

The service sends the bearer token in the Authorization header. All actions use `/api/listening-history`. Supply the requested year as a query parameter for every action except `ping`.

| Method | Action | Purpose |
| --- | --- | --- |
| GET | `ping` | Check deployment and authentication before the first recording year. |
| POST | `save` | Validate and store a batch of 1–100 plays. |
| GET | `read` | Read up to 20 batches. Pass the returned `next` value as `after` for the following page. |
| GET | `status` | Check whether the story was completed. |
| POST | `complete` | Record completion once December begins for the requested year. |

The app controls when the story appears. The API permits authenticated reads during the recording period.

## Android Compatibility and Native Configuration

### Android SDK configuration

**The Android application uses the package/namespace:**

```text
com.audio.beat.app
```

**The current Android build targets:**

| **Android setting** | **Current value** |
| :--- | :--- |
| **Target SDK** | API 36 |
| **Target Android version** | Android 16 |
| **Application ID** | `com.audio.beat.app` |
| **Version** | `1.0` |
| **Java target** | 21 |
| **Kotlin JVM target** | 21 |
| **Media3** | 1.10.1 |

The app-level Gradle file obtains the SDK values from the root Android project:

```gradle
compileSdk = rootProject.ext.compileSdkVersion

minSdkVersion rootProject.ext.minSdkVersion
targetSdkVersion rootProject.ext.targetSdkVersion
```

The current app build has been observed running with `targetSdkVersion=36`.

The exact minimum installable Android version is controlled by:

```text
rootProject.ext.minSdkVersion
```

in the Android root configuration (normally `android/variables.gradle`). When documenting or changing the minimum supported Android version, use that value as the source of truth instead of changing only `android/app/build.gradle`.

The application is designed to handle newer Android permission models while retaining compatibility logic for older Android releases.

---

### Android permissions

**Audio Beat declares only the Android permissions required for networking, local music discovery, external audio-output information, notifications and foreground media playback.**

| **Permission** | **Android relevance** | **Why Audio Beat needs it** |
| :--- | :--- | :--- |
| `android.permission.INTERNET` | All supported Android versions | Connects to the Netlify backend, streams Cloudinary media, retrieves LRCLIB lyrics, downloads artwork and obtains artist images. |
| `android.permission.READ_MEDIA_AUDIO` | Android 13+ / API 33+ | Allows the local music scanner to read audio files exposed by Android's media store. |
| `android.permission.READ_EXTERNAL_STORAGE` | Android 12L / API 32 and below | Legacy local-audio access for Android versions before `READ_MEDIA_AUDIO`. The manifest limits this permission with `maxSdkVersion="32"`. |
| `android.permission.BLUETOOTH_CONNECT` | Android 12+ / API 31+ | Allows the app to inspect connected Bluetooth audio devices and display the active external output. |
| `android.permission.FOREGROUND_SERVICE` | Android foreground playback | Allows the native Media3 playback service to continue running while the app is backgrounded. |
| `android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK` | Newer Android versions | Declares that the foreground service is specifically performing media playback. |
| `android.permission.POST_NOTIFICATIONS` | Android 13+ / API 33+ | Allows notification-related UI where required by the Android notification permission model. |

The audio-output plugin checks the Android version before requesting Bluetooth permission.

Audio Beat does **not** require microphone access to play music and does not need permissions such as camera, contacts or location for its normal music-player functionality.

---

### Native Android components

The React application communicates with native Android code through Capacitor plugins.

Important native components include:

```text
MainActivity
MusicScannerPlugin
AudioPlayerPlugin
AudioOutputPlugin
VideoStoragePlugin
AndroidAutoLibraryPlugin
MusicPlaybackService
```

Their responsibilities are approximately:

| **Component** | **Responsibility** |
| :--- | :--- |
| `MusicScannerPlugin` | Reads songs available through the Android media store. |
| `AudioPlayerPlugin` | Connects React playback commands to the native Media3 controller/session. |
| `MusicPlaybackService` | Owns ExoPlayer/Media3 playback, the media session and background audio lifecycle. |
| `AudioOutputPlugin` | Reports active external audio outputs such as Bluetooth, wired, USB or car audio. |
| `VideoStoragePlugin` | Downloads, stores and reuses song video backgrounds locally. |
| `AndroidAutoLibraryPlugin` | Synchronizes library data needed by Android Auto into native persistent storage. |

---

### Playback and offline storage

The native service handles audio focus, background playback, notification and lock-screen controls. Playback pauses when an output disconnects and Android signals that audio would move to the speaker. The selected queue determines what Next and Previous play.

Media3 caches up to **500 MB** of cloud audio in `cloudinary_audio_cache`. Offline playback depends on which portions remain cached. Local songs play directly from the device.

## Data and Persistence Overview

Audio Beat stores different information in the appropriate layer.

| **Data** | **Storage / location** |
| :--- | :--- |
| Cloud music files | Cloudinary |
| Cloud album artwork | Cloudinary + local artwork cache |
| Optional cloud song videos | Cloudinary + local video storage when downloaded |
| Cloud catalogue metadata | Netlify response + client-side cached catalogue |
| Cloud audio playback cache | Android Media3 persistent cache |
| Recently Played | Local application storage |
| Play counts / Most Played | Local application storage |
| Liked songs | Local application storage |
| Playlists | Local application storage |
| Top Artists history | Local application storage |
| Cached Top Artist images | Local browser/WebView cache |
| Android Auto browse library snapshot | Native Android persistent storage |
| User profile name/settings | Local application storage |
| Pending Wrapped plays and completion updates | WebView local storage until sync |
| Synced annual history and completion | Netlify Blobs |

---

## Cloud catalogue

Netlify Functions use server-side Cloudinary credentials to look up resources and return song metadata and delivery URLs. Media3 streams audio directly from Cloudinary. The catalogue routes include `GET /api/songs`, `GET /api/search?q=<query>` and `GET /api/albums`.

Configure the Cloudinary variables listed below in the catalogue backend. Keep uploads on a trusted development machine.

## Cloud Music Ingestion

**Songs are added to the cloud catalogue using the project's Node.js ingestion script:**

```text
ingest-song.mjs
```

**Run this file whenever a new song needs to be added to the Audio Beat Cloudinary catalogue.**

> **Security:** Do not put Cloudinary credentials directly inside the script. The uploader reads them from environment variables.

### Ingestion script requirements

The uploader uses:

- `cloudinary`
- `music-metadata`
- `dotenv`

If these packages are not already installed in the folder containing the script:

```bash
npm install cloudinary music-metadata dotenv
```

### Required environment variables

Create a local `.env` file beside the ingestion script:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_SONG_FOLDER=audio-beat/songs
```

**Never commit this `.env` file to GitHub.**

---

### Uploading a Song to Cloudinary

### Option 1 — run the script and enter the path when prompted

```bash
node ingest-song.mjs
```

The script asks:

```text
Enter song path:
```

Example:

```text
C:\Music\My Song.mp3
```

### Option 2 — provide the audio path directly

```bash
node ingest-song.mjs "C:\Music\My Song.mp3"
```

The script then reads the file's audio metadata automatically.

---

### Metadata Extracted During Ingestion

Using `music-metadata`, the uploader reads available information such as:

- title
- artist
- album
- genre
- release year
- track number
- track total
- disc number
- disc total
- duration
- embedded artwork

This information is stored with the Cloudinary audio resource so the backend can build the application's catalogue.

---

### Album-Art Flow During Upload

If the audio contains embedded artwork, the uploader asks:

```text
Album art option:

1. Upload embedded MP3 artwork
2. Reuse existing Cloudinary image URL
3. No album art
```

### Choice 1 — upload embedded artwork

The embedded image is extracted and uploaded to:

```text
audio-beat/artwork
```

### Choice 2 — reuse existing artwork

Paste a secure Cloudinary image URL containing:

```text
https://res.cloudinary.com/
```

and:

```text
/image/upload/
```

This is useful when multiple songs use the same album artwork.

### Choice 3 — no artwork

No album-art URL is attached to the song.

### When no embedded artwork exists

The uploader asks:

```text
Enter existing Cloudinary album art URL (leave blank for no album art):
```

Paste an existing Cloudinary image URL or press Enter to continue without artwork.

---

### Optional Song Video

The uploader also asks:

```text
Enter video path / existing Cloudinary video URL (leave blank for no video):
```

### Upload a new video

Enter a local path such as:

```text
C:\Videos\My Song.mp4
```

The video is uploaded to:

```text
audio-beat/videos
```

### Reuse an existing Cloudinary video

Paste an existing Cloudinary video URL containing:

```text
https://res.cloudinary.com/
```

and:

```text
/video/upload/
```

This allows multiple songs to reuse the same Cloudinary video instead of uploading duplicates.

### No video

Press Enter without entering anything.

---

### Complete Song Upload Flow

```text
Run ingest-song.mjs
        ↓
Enter/select audio file
        ↓
Read audio metadata
        ↓
Detect embedded album artwork
        ↓
Upload artwork / reuse artwork / no artwork
        ↓
Enter local video path / existing video URL / no video
        ↓
Build Cloudinary context metadata
        ↓
Upload audio
        ↓
Store song in Cloudinary
        ↓
Backend catalogue reads the resource
        ↓
Audio Beat receives it through the API
```

Audio resources are stored by default in:

```text
audio-beat/songs
```

Cloudinary handles audio uploads as `video` resource types.

The uploader stores useful catalogue metadata including title, artist, album, duration, genre, year, track/disc data, artwork URL and optional video URL.

After a successful upload, the terminal reports information such as:

```text
Song uploaded successfully

Title
Artist
Album
Duration
Asset ID
Public ID
Folder
Artwork
Video
Stream URL
```

---

### How Cloud Songs Reach the App

**Uploading a song does not require editing the React app.**

```text
Cloudinary
    ↓
Netlify backend catalogue
    ↓
CloudMusicService
    ↓
PlayerContext
    ↓
Home / Search / Albums / Library / Music Trivia
```

The backend reads supported audio assets from the Cloudinary song folder and normalizes their metadata for the app.

Supported cloud audio formats include:

- MP3
- M4A
- AAC
- WAV
- FLAC
- OGG

The backend catalogue may cache its response briefly, so a newly uploaded song may not appear immediately.

---

## Music Trivia

Music Trivia is in development. It generates questions from the Cloudinary catalogue.

The game contains:

- 5 rounds
- 7 questions per round
- 3 lives for the full game
- progressively shorter timers

| **Round** | **Time per question** |
| :--- | ---: |
| 1 | 30 seconds |
| 2 | 25 seconds |
| 3 | 20 seconds |
| 4 | 15 seconds |
| 5 | 10 seconds |

A wrong answer costs one life.

If the timer reaches zero without an answer, one life is lost and the game proceeds to the next question.

When all three lives are lost, the game ends.

Completing all five rounds declares the player the winner.

Trivia uses Cloudinary song metadata such as title, artist, album, release year, album artwork and audio URL.

For audio-recognition questions, the excerpt is always played from the exact underlying song associated with that question.

---

## Android Auto

> **Supported:** Audio Beat includes **Android Auto media integration** for browsing and controlling music from a compatible vehicle/head unit.

**Audio Beat exposes its library through the native Android Media3 library/session layer.** Android Auto uses the app's media-library/session integration to present a **driver-optimized native car interface** rather than mirroring the React phone UI.

The browse structure is:

```text
Audio Beat
├── Recently Played
├── Liked Songs
├── Playlists
│   └── <playlist name>
└── All Songs
```

Selecting a song installs the appropriate queue so **Next** and **Previous** remain inside the selected category or playlist.

Android Auto support covers the **music/media experience**. Lyrics and decorative song-video backgrounds remain phone-app features and are not part of the Android Auto browsing interface.

According to the official Android documentation, Android Auto provides a driver-optimized experience by connecting a compatible Android phone app to a supported vehicle or aftermarket head unit.

---

## Important Project Directories

```text
audio-beat/
├── android/
│   └── app/
│       └── src/main/
│           └── java/com/audio/beat/app/
│
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── plugins/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── wrapped/
│       ├── Integration.tsx
│       ├── WrappedSchedule.ts
│       ├── ListeningHistoryService.ts
│       ├── WrappedStories/
│       └── shared/wrapped/
│
├── ingest-song.mjs
├── package.json
├── package-lock.json
├── capacitor.config.*
├── vite.config.*
└── README.md
```

---

### Wrapped source guide

| File under `src/wrapped/` | Responsibility |
| --- | --- |
| `Integration.tsx` | Connects playback tracking, story availability and completion to the app. |
| `WrappedSchedule.ts` | Defines the first supported year and recording window in IST. |
| `ListeningHistoryService.ts` | Queues plays, syncs pending records and merges annual history. |
| `shared/wrapped/data.ts` | Calculates statistics and matches historical plays to library tracks. |
| `shared/wrapped/useStoryAudio.ts` | Handles excerpts, transitions and audio cleanup. |
| `WrappedStories/index.tsx` | Controls slide order, artist cards, replay and completion. |

## Environment Variables and Repository Security

**This project uses environment variables for private credentials and deployment-specific configuration.**

### Never commit

Do not publish:

- `.env`
- Cloudinary API secrets
- private API keys
- access tokens
- signing passwords
- Android keystores
- `key.properties`
- `keystore.properties`
- private keys

Recommended `.gitignore` entries:

```gitignore
node_modules/
dist/

.env
.env.*
!.env.example

android/.gradle/
android/build/
android/app/build/
android/local.properties
android/app/src/main/assets/public/
.netlify/

*.jks
*.keystore
key.properties
keystore.properties

*.apk
*.aab
```

### Before publishing

Review staged files locally. Keep generated web assets, APKs, signing keys, real environment files and personal listening exports out of the repository. If a credential has already been shared, rotate it.

```bash
git status --short
git diff --cached --stat
git diff --cached
```

## References and Official Documentation

The following official resources were used as technical references while developing, integrating, testing, and documenting Audio Beat.

| **Technology / Service** | **Role in Audio Beat** | **Official reference** |
| :--- | :--- | :--- |
| **ChatGPT by OpenAI** | Development assistance, debugging support, architecture discussion and documentation assistance | [ChatGPT](https://chatgpt.com/) |
| **Android Developers** | Android platform APIs, permissions, services and native application development | [Android Developers](https://developer.android.com/) |
| **Jetpack Media3** | Native audio playback, ExoPlayer, media sessions, media controllers and library browsing | [Jetpack Media3](https://developer.android.com/media/media3) |
| **Android Auto** | Driver-optimized media browsing and playback integration | [Android Auto media-app documentation](https://developer.android.com/training/cars/media/auto) |
| **Android for Cars** | Media-app architecture and car-platform integration guidance | [Android for Cars — Media](https://developer.android.com/media/implement/surfaces/cars) |
| **Cloudinary** | Cloud storage and delivery for songs, album artwork and optional videos | [Cloudinary Documentation](https://cloudinary.com/documentation/) |
| **Cloudinary Upload API** | Media upload and asset-management reference used by the ingestion workflow | [Cloudinary Upload API](https://cloudinary.com/documentation/image_upload_api_reference) |
| **Netlify Functions** | Backend/API layer between the mobile client and Cloudinary administration APIs | [Netlify Functions](https://docs.netlify.com/build/functions/overview/) |
| **Netlify Environment Variables** | Server-side storage of API credentials and deployment configuration | [Netlify environment variables](https://docs.netlify.com/build/functions/environment-variables/) |
| **Netlify Blobs** | Listening history and completion | [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) |
| **Vite environment variables** | Client build configuration | [Environment variables and modes](https://vite.dev/guide/env-and-mode) |
| **LRCLIB** | Synced and plain lyric retrieval | [LRCLIB API Documentation](https://lrclib.net/docs) |
| **TheAudioDB** | Artist-image lookup for the Top Artists experience | [TheAudioDB Music API](https://www.theaudiodb.com/free_music_api) |
| **Capacitor** | Bridge between the React/TypeScript application and native Android/Kotlin functionality | [Capacitor Documentation](https://capacitorjs.com/docs) |
| **React** | Frontend component architecture and application UI | [React Documentation](https://react.dev/) |
| **TypeScript** | Typed frontend/application development | [TypeScript Documentation](https://www.typescriptlang.org/docs/) |
| **Vite** | Frontend development server and production build tooling | [Vite Documentation](https://vite.dev/guide/) |

### Development-assistance reference

**ChatGPT by OpenAI** was used as a development-assistance tool during parts of the project's iterative design, debugging, code review and documentation process.

- **ChatGPT:** [https://chatgpt.com/](https://chatgpt.com/)
- **OpenAI:** [https://openai.com/](https://openai.com/)

The application itself does **not** depend on ChatGPT or the OpenAI API at runtime unless such an integration is explicitly added in the future.

---

## Project Status

Audio Beat is under active development.

---

## Disclaimer

Music files, album artwork, artist imagery, lyrics and other third-party media are subject to their respective owners' rights and service terms.

This repository is intended to demonstrate the application's architecture and source code. Private credentials and production secrets are intentionally excluded.
