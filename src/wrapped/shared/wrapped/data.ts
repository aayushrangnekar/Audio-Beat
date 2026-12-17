import { ArtistImageService } from "../../../services/ArtistImageService";

// Wrapped data for the year. In the real app these come from `computeWrapped`
// run over the play log the player records all year.

export type Song = {
  id: string
  title: string
  artist: string
  album: string
  cover: string
  releaseYear: number
  audio: string
}

export type Artist = {
  rank: number
  name: string
  photo: string
  minutes: number
  topSong: string
  audio: string
  color: string
  ink: string
}

export const songs: Record<string, Song> = {};

const empty: Song = {
  id: '',
  title: 'No recorded song',
  artist: '',
  album: '',
  cover: '',
  releaseYear: 0,
  audio: '',
};

export let firstPlay = {
  song: empty,
  playedAt: '',
};

export let topSong = empty;

export let topSongs: {
  song: Song;
  plays: number;
}[] = [];

export let monthlyTop: {
  month: string;
  song: Song;
}[] = [];

export let topArtists: Artist[] = [];

export let recentlyPlayed: Song[] = [];

export const artistByRank = (rank: number) =>
  topArtists.find(a => a.rank === rank) ?? topArtists[0];

// ---- Load Wrapped Story -----------------------------------------------------

export async function loadStory(
  plays: PlayEvent[],
  year: number,
  library: Song[]
) {
  const stats = computeWrapped(plays, year);

  const lookup = (id: string): Song => {
    const p = plays.find(x => x.songId === id);

    return library.find(x => x.id === id) ??
      (
        p
          ? {
              ...empty,
              id,
              title: p.title,
              artist: p.artist,
              cover: p.cover,
              releaseYear: p.releaseYear ?? 0,
            }
          : empty
      );
  };

  // First played song

  firstPlay = {
    song: lookup(stats.firstPlay?.songId ?? ''),
    playedAt: stats.firstPlay?.startedAt ?? '',
  };

  // Top songs

  topSongs = stats.topSongs.map(([id, plays]) => ({
    song: lookup(id),
    plays,
  }));

  topSong = topSongs[0]?.song ?? empty;

  // Month-wise top songs

  monthlyTop = stats.monthly.flatMap((id, i) =>
    id
      ? [
          {
            month: new Date(2000, i, 1).toLocaleString(
              'en',
              { month: 'long' }
            ),
            song: lookup(id),
          },
        ]
      : []
  );

  // Original Wrapped artist card colors

  const colors = [
    '#ffc93c',
    '#2b1260',
    '#ff6a1f',
    '#ff4fa3',
    '#2340ff',
  ];

  // Top artists with actual TheAudioDB artist photographs.
  // Reuses the same ArtistImageService as Home.tsx.

  topArtists = await Promise.all(
    stats.topArtists.map(async ([name], i) => {
      const own = plays.filter(p => p.artist === name);

      const song = lookup(
        computeWrapped(own, year).topSongs[0]?.[0] ?? ''
      );

      let artistPhoto: string | null = null;

      try {
        artistPhoto =
          await ArtistImageService.getArtistImage(name);
      } catch (error) {
        console.warn(
          `Unable to retrieve Wrapped artist image for "${name}":`,
          error
        );
      }

      return {
        rank: i + 1,
        name,

        // Actual artist photograph from TheAudioDB.
        // Fall back to album artwork if unavailable.

        photo: artistPhoto || song.cover,

        minutes: Math.round(
          own.reduce((n, p) => n + p.msPlayed, 0) / 60000
        ),

        topSong: song.title,
        audio: song.audio,
        color: colors[i],

        ink:
          i === 1 || i === 4
            ? '#f5f1e8'
            : '#0d0d0f',
      };
    })
  );

  return stats;
}

/**
 * Listening age from the average release year of what was played, weighted by
 * plays. Music mostly from the 2000s lands in the 30s; brand-new releases land
 * in the teens; classics push it towards 99.
 */

export function listeningAge(
  averageReleaseYear: number,
  year: number
) {
  return Math.min(
    99,
    Math.max(
      1,
      Math.round(year - averageReleaseYear + 16)
    )
  );
}

// ---- Tracking ---------------------------------------------------------------
// The player logs a PlayEvent whenever a track plays for 30s or more.
// At year end, computeWrapped turns that log into everything the story shows.

export type PlayEvent = {
  songId: string
  title: string
  artist: string
  cover: string

  /** From the file's metadata (ID3 TYER/TDRC, Vorbis DATE, MP4 ©day). */

  releaseYear?: number
  startedAt: string
  msPlayed: number
}

export function computeWrapped(
  plays: PlayEvent[],
  year: number
) {
  const inYear = plays
    .filter(
      (p) => new Date(p.startedAt).getFullYear() === year
    )
    .sort(
      (a, b) => a.startedAt.localeCompare(b.startedAt)
    );

  const minutes = Math.round(
    inYear.reduce(
      (t, p) => t + p.msPlayed,
      0
    ) / 60000
  );

  const countBy = <T,>(
    list: T[],
    key: (x: T) => string
  ) => {
    const m = new Map<string, number>();

    list.forEach(
      (x) => m.set(
        key(x),
        (m.get(key(x)) ?? 0) + 1
      )
    );

    return [...m.entries()].sort(
      (a, b) => b[1] - a[1]
    );
  };

  const dated = inYear.filter(
    (p) => p.releaseYear
  );

  const averageReleaseYear = dated.length
    ? dated.reduce(
        (t, p) => t + (p.releaseYear as number),
        0
      ) / dated.length
    : year;

  const monthly = Array.from(
    { length: 12 },
    (_, m) => {
      const ofMonth = inYear.filter(
        (p) => new Date(p.startedAt).getMonth() === m
      );

      return countBy(
        ofMonth,
        (p) => p.songId
      )[0]?.[0] ?? null;
    }
  );

  return {
    firstPlay: inYear[0] ?? null,

    minutes,

    topSongs: countBy(
      inYear,
      (p) => p.songId
    ).slice(0, 5),

    artistCount: new Set(
      inYear.map((p) => p.artist)
    ).size,

    topArtists: countBy(
      inYear,
      (p) => p.artist
    ).slice(0, 5),

    monthly,

    averageReleaseYear,

    listeningAge: listeningAge(
      averageReleaseYear,
      year
    ),
  };
}

export type WrappedStats = ReturnType<typeof computeWrapped>;
