# Audio Beat

*Sound Without Limits · Feel Every Beat*

Audio Beat is an Android music player that brings songs on your device and a Cloudinary catalogue into one library. Browse albums, build playlists, follow synchronised lyrics and control playback from your phone or Android Auto. Each December, Audio Beat Wrapped turns your listening history into a personal year in music.

[Listening guide](#listening-guide) · [Architecture](#architecture) · [Getting started](#getting-started) · [Cloud catalogue](#cloud-catalogue) · [Listening history](#listening-history) · [Project structure](#project-structure)

## Listening guide

### Find your music

On startup, Audio Beat restores your saved preferences and loads music from the Android media library and the cloud catalogue. Grant audio access when prompted to include files stored on your device. Local songs play directly from the device without an upload.

| Tab | What you can do |
| --- | --- |
| **Home** | Return to Recently Played, browse Most Played and explore Top Artists. |
| **Search** | Find tracks from either source or jump to a letter in the song list. |
| **Albums** | Tap or drag along the alphabetical index, open an album and select a track. Going back restores your position in the grid. |
| **Library** | Browse liked songs, manage playlists and access local files. |

Albums are grouped by name. Tracks with the same album title appear together even when their artist tags differ.

Open the profile menu to reach **Settings & Privacy**. You can hide the rotating vinyl on Home and control automatic scrolling for Top Artists and Recently Played. The bottom navigation stays hidden while settings are open.

### Control playback

Select a song to start a queue from the current album, playlist or list. **Previous** and **Next** follow that queue. The mini player stays available while you browse. Tap the artwork or title to open **Now Playing**.

The player takes its colours from the album cover. Long titles and artist names scroll when they exceed the available space. A thin highlight moves across the progress bar while the track buffers. Drag the bar to seek, tap the heart to like the song or open the device control to check the active audio output.

Playback continues in the background with notification and lock-screen controls. The Android service handles audio focus and pauses playback when Android signals that a disconnected output would cause audio to play through the speaker.

### Follow the lyrics

When synchronised lyrics are available, a compact card displays the opening lines in muted text. The preview stays still as the song advances. The card stays hidden while lyrics load, when no timed lyrics are available or when lyrics are disabled in the player menu.

Tap **Show lyrics** to open the full view. The current line follows playback, and a musical note marks longer instrumental passages.

- Tap a line to seek to its timestamp.
- Scroll manually to pause automatic scrolling for four seconds.
- Pinch to resize the text between 75% and 150%.

### View a video background

Swipe left on the cover to open the video panel and right to return to the artwork. Cloud songs offer the panel when the catalogue includes a video. For local songs, the panel provides controls for linking a video. Audio Beat reuses downloaded videos on subsequent plays.

### Listen in the car

Android Auto presents **Recently Played**, **Liked Songs**, **Playlists** and **All Songs** through the native Media3 library. Selecting a track sets the queue for that category or playlist. Lyrics and video backgrounds remain on the phone.

### Play Music Trivia

Open **Music Trivia** from the profile menu to answer questions about songs, artists, albums, release years and artwork. Audio questions play an excerpt from the track the question refers to.

The game has five rounds of seven questions. You start with three lives for the entire game. Each incorrect answer or timeout costs one life. Finish all 35 questions with a life remaining to win.

| Round | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seconds per question | 30 | 25 | 20 | 15 | 10 |

Music Trivia is under active development.

### Revisit your year with Audio Beat Wrapped

Wrapped opens on **1 December at midnight India Standard Time (UTC+05:30)**. The first edition covers 2027. The year on the story and the two-digit year on the Home card update automatically.

| Annual period | What happens |
| --- | --- |
| 1 January through 30 November | A play qualifies after 30 seconds of listening. The time the track started determines which recording period it belongs to. |
| 1–31 December | Find Wrapped above Recently Played on Home. After completing it, replay it from the profile menu below Music Trivia. December plays are excluded. |
| 1 January of the following year | The previous recap leaves the app and recording begins for the next edition. |

Swipe up to move forward and down to revisit a slide. The story begins with a personal greeting and the first qualifying song of the year. If the track is available, a random excerpt plays as its card appears.

Your most-played track accompanies the listening tally and total minutes. **Listening age** uses the average release year of the songs you played, weighted by play count. The following slides show up to five top songs and the leading track for each month with qualifying plays.

The story ends with the number of artists you heard and a pack of up to five artist cards. Open the pack to count down to your most-played artist. Each card pairs a portrait with listening minutes and a favourite track. Album artwork fills in when a portrait is unavailable.

## Architecture

React and TypeScript provide the interface. Capacitor connects the web app to Kotlin plugins, and Android Media3 manages the playback queue. Both local and cloud tracks use the same song model in `PlayerContext`.

```mermaid
flowchart TD
    Device[Android media library] --> Scanner[MusicScannerPlugin]
    Scanner --> Player[PlayerContext]
    Cloud[Cloudinary] -->|Metadata| Catalogue[Netlify catalogue API]
    Catalogue -->|Songs and delivery URLs| Player
    UI[React screens] <--> Player
    Player -->|Queue and playback commands| Bridge[AudioPlayerPlugin]
    Bridge --> Media[MusicPlaybackService]
    Device -->|Local audio| Media
    Cloud -->|Streamed audio| Media
    Media <--> Controls[Android Auto and system controls]
    Player -->|Eligible plays| History[ListeningHistoryService]
    History <-->|History and completion| API[Netlify history API]
    API <--> Blobs[Netlify Blobs]
```

| Layer | Technologies and responsibilities |
| --- | --- |
| Interface | React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React and Sonner |
| Native integration | Capacitor and Kotlin connect the interface to Android media, storage and audio routing. |
| Playback | ExoPlayer plays local content URIs and cloud streams. Media3 exposes the session and browsable library. |
| Catalogue | Netlify Functions read Cloudinary metadata and return delivery URLs. Media3 streams directly from Cloudinary. |
| Lyrics and portraits | LRCLIB supplies timed lyrics. TheAudioDB supplies artist images for Home and Wrapped. |
| Annual history | A Netlify Function validates plays and stores history and completion records in Netlify Blobs. |

### Local storage and offline playback

| Data | Storage and offline behaviour |
| --- | --- |
| Local audio | Android reads the original files on the device. |
| Cloud catalogue and covers | The last saved catalogue and cached artwork can load without a connection. |
| Cloud audio | Media3 stores up to 500 MB in `cloudinary_audio_cache`. Offline playback depends on which portions of a track remain cached. |
| Artist portraits and videos | The WebView caches artist images. The native video plugin reuses downloaded files. |
| Library and preferences | Playlists, likes, recent plays, play counts, Top Artists, profile details and settings stay in local app storage. |
| Android Auto | Native storage holds a snapshot of the browsable library. |
| Wrapped | Pending plays and completion updates stay on the device until sync. Opening a recap requires a successful history read. |

### Rendering and network requests

Screens that only need song information can subscribe separately from frequent playback progress updates. Tab preloading, lazy artwork loading and asynchronous image decoding reduce work during navigation.

Home and Wrapped share artist lookups. The service matches names, combines duplicate requests and spaces searches at least 2.1 seconds apart. It caches successful image URLs for 30 days and missing results for seven days. Network errors and rate limits trigger a temporary cooldown.

## Getting started

### Development environment

Install Node.js and npm for web development. For Android builds, install Android Studio, JDK 21 and the Android SDK required by the Gradle project.

| Android setting | Project value |
| --- | --- |
| Application ID and namespace | `com.audio.beat.app` |
| App version | 1.0 |
| Target SDK | API 36 (Android 16) |
| Minimum SDK | See `minSdkVersion` in `android/variables.gradle` |
| Java and Kotlin JVM targets | 21 |
| Media3 | 1.10.1 |

### Run the interface locally

From the root of the cloned repository, install the locked dependencies and start Vite.

```bash
npm ci
npm run dev
```

Use the development URL printed by Vite to review the interface. Test local scanning, background playback, audio routing and Android Auto on Android.

For a connected deployment, configure the [cloud catalogue](#cloud-catalogue) and [listening history](#listening-history) before building the app. Restart Vite after changing client environment variables.

### Build for Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Select a device in Android Studio and run the app. Repeat the build and sync steps whenever you change frontend code or client configuration.

### Android permissions

| Permission | Purpose |
| --- | --- |
| `INTERNET` | Retrieve the catalogue, stream media, fetch images and lyrics, and sync history. |
| `READ_MEDIA_AUDIO` | Discover local audio on Android 13 and later. |
| `READ_EXTERNAL_STORAGE` | Read local audio on Android 12L and earlier, limited to API 32. |
| `BLUETOOTH_CONNECT` | Identify connected Bluetooth outputs on Android 12 and later. |
| `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` | Run the background playback service. |
| `POST_NOTIFICATIONS` | Support notification features on Android 13 and later. |

Runtime prompts depend on the Android version and the feature in use. Normal music playback requires no microphone, camera, contact or location access.

## Cloud catalogue

The catalogue backend reads Cloudinary resources and returns song metadata and delivery URLs through three routes.

| Request | Result |
| --- | --- |
| `GET /api/songs` | Song catalogue |
| `GET /api/search?q=<query>` | Matching catalogue entries |
| `GET /api/albums` | Album listings |

### Configure Cloudinary

Set the following variables in the Netlify catalogue function environment. For uploads, create a separate, untracked `.env` beside `ingest-song.mjs` on a trusted machine. Fill in the values for your Cloudinary account and use the same song folder in both environments.

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_SONG_FOLDER=audio-beat/songs
```

Keep Cloudinary administration credentials out of the mobile client. The player only needs the delivery URLs returned by the catalogue.

### Upload a song

The ingestion script uses `cloudinary`, `music-metadata` and `dotenv`. If they are missing, install them in the uploader directory.

```bash
npm install cloudinary music-metadata dotenv
```

Run `node ingest-song.mjs` for an interactive prompt or pass the audio file directly.

```powershell
node ingest-song.mjs "C:\Music\My Song.mp3"
```

1. **Audio.** The script reads available tags, including title, artist, album, genre, release year, track and disc numbers, totals, duration and embedded artwork.
2. **Cover.** Upload the embedded image, reuse a Cloudinary image URL or skip artwork. If the file has no embedded cover, paste an existing URL or leave the prompt blank.
3. **Video.** Enter a local video path, paste a Cloudinary video URL or leave the prompt blank.
4. **Verification.** Check the returned asset ID, public ID, folder and delivery URLs. The song appears when the catalogue refreshes.

| Asset | Default folder | Delivery path |
| --- | --- | --- |
| Audio | `audio-beat/songs` | `/video/upload/` |
| Album cover | `audio-beat/artwork` | `/image/upload/` |
| Background video | `audio-beat/videos` | `/video/upload/` |

Cloudinary uses its video resource type for audio uploads. The catalogue supports MP3, M4A, AAC, WAV, FLAC and OGG. Reuse the same HTTPS image URL for tracks that share a cover.

## Listening history

### Configure a personal deployment

> [!WARNING]
> The history backend uses one shared bearer token. Anyone with that token can read and add to the same listening history and mark a recap complete. Vite embeds client variables in the APK. Keep personal builds private. Public distribution requires individual authentication and server-side separation of each listener’s records.

Deploy the history function with `@netlify/blobs` and set `AUDIO_BEAT_HISTORY_TOKEN` in its Netlify environment to a random value of at least 32 characters.

Create `.env.local` beside the frontend’s `package.json`. Replace the example endpoint with your deployed route and supply the matching token locally.

```env
VITE_AUDIO_BEAT_HISTORY_BASE=https://your-site.example/api/listening-history
VITE_AUDIO_BEAT_HISTORY_TOKEN=
```

Rebuild and sync the Android project after changing these values. Use the authenticated `ping` action to check connectivity independently of the annual schedule.

### Recording and synchronisation

Each qualifying play includes a play ID, song metadata, start time, listening duration and track completion flag. The service queues records locally and uploads up to 100 at a time. A play recorded offline can sync after the November cutoff if its start time qualifies. Clearing app storage before sync can discard pending plays.

Netlify Blobs keeps the two kinds of records separate.

| Storage key | Contents |
| --- | --- |
| `history/<year>/<digest>` | An immutable batch of plays. Retrying an identical batch reuses its key. |
| `status/<year>` | The completion flag and timestamp for the annual story. |

When building a recap, the client merges server records with pending plays by ID and keeps the longest listening duration for each play. The annual reset removes the previous story from the interface. Stored history remains in Netlify Blobs.

### History API

Send requests to `/api/listening-history` with the `Authorization: Bearer <token>` header. Set the `action` query parameter and include `year` for every action except `ping`.

| Method | Action | Behaviour |
| --- | --- | --- |
| GET | `ping` | Check service availability and authentication. |
| POST | `save` | Validate and save a JSON array of 1–100 plays. |
| GET | `read` | Return up to 20 batches. Pass `next` as `after` until `next` is null. |
| GET | `status` | Retrieve the annual story completion flag. |
| POST | `complete` | Record completion from 1 December of the requested year onward. |

The app controls December visibility. Authenticated history reads are available during the recording period.

## Project structure

| Location | Responsibility |
| --- | --- |
| `src/pages/` | Home, Search, Albums and Library |
| `src/components/` | Shared controls, Now Playing, lyrics, settings and Music Trivia |
| `src/context/` | Player and profile state |
| `src/services/` | Catalogue access, lyric retrieval and artist image lookups |
| `src/plugins/` | TypeScript interfaces for native Capacitor plugins |
| `src/types/` and `src/utils/` | Shared models, formatting and artwork themes |
| `src/wrapped/` | Annual schedule, history sync, statistics and story screens |
| `android/app/src/main/java/com/audio/beat/app/` | Kotlin plugins and playback service |
| `ingest-song.mjs` | Cloudinary upload utility |

### Wrapped source guide

| File under `src/wrapped/` | Responsibility |
|

### Native Android components

`MainActivity` registers the Capacitor plugins that connect the web interface to Android.

| Component | Responsibility |
| :--- | :--- |
| `MusicScannerPlugin` | Reads songs available through the Android media store. |
| `AudioPlayerPlugin` | Connects React playback commands to the native Media3 controller/session. |
| `MusicPlaybackService` | Owns ExoPlayer/Media3 playback, the media session and background audio lifecycle. |
| `AudioOutputPlugin` | Reports active external audio outputs such as Bluetooth, wired, USB or car audio. |
| `VideoStoragePlugin` | Downloads, stores and reuses song video backgrounds locally. |
| `AndroidAutoLibraryPlugin` | Synchronises library data needed by Android Auto into native persistent storage. |

## Repository security

Commit a blank `.env.example` for contributors. Keep real environment files, signing material and generated builds out of Git. Review the staged diff before publishing and rotate any credential that has been exposed.

<details>
<summary>Recommended .gitignore entries</summary>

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

</details>

## Documentation and credits

- **Frontend** · [React](https://react.dev/) · [TypeScript](https://www.typescriptlang.org/docs/) · [Vite](https://vite.dev/guide/) · [Client environment variables](https://vite.dev/guide/env-and-mode)
- **Android** · [Capacitor](https://capacitorjs.com/docs) · [Android Developers](https://developer.android.com/) · [Media3](https://developer.android.com/media/media3) · [Android Auto](https://developer.android.com/training/cars/media/auto)
- **Backend** · [Netlify Functions](https://docs.netlify.com/build/functions/overview/) · [Environment variables](https://docs.netlify.com/build/functions/environment-variables/) · [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/)
- **Media** · [Cloudinary](https://cloudinary.com/documentation/) · [Upload API](https://cloudinary.com/documentation/image_upload_api_reference) · [LRCLIB](https://lrclib.net/docs) · [TheAudioDB](https://www.theaudiodb.com/free_music_api)

[ChatGPT by OpenAI](https://chatgpt.com/) assisted with design, debugging, code review and documentation. Audio Beat runs independently of the OpenAI API.

Music, artwork, artist photographs, lyrics and videos remain subject to their owners’ rights and the terms of the services that provide them. Use media you have permission to upload and distribute.

<!-- Testing GitHub YOLO achievement -->
