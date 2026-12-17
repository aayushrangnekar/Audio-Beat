import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Sparkles } from 'lucide-react';

import { usePlayer } from '../context/PlayerContext';
import { useProfile } from '../context/ProfileContext';

import Wrapped from './WrappedStories';
import { WrappedCard } from './WrappedHome';
import WrappedLoader from './WrappedLoader';

import {
  loadStory,
  computeWrapped,
} from './shared/wrapped/data';

import * as History from './ListeningHistoryService';

import {
  yearOf as yearNow,
  isRecordingTime,
  isWrappedAvailable as available,
  eligibleInterval,
} from './WrappedSchedule';

type Player = ReturnType<typeof usePlayer>;

const Context = createContext({
  ready: false,
  done: false,
  year: yearNow(),
  open: () => {},
});

// Separate the rapidly changing player context
// from the Wrapped UI provider.

function ListeningTracker({
  playerRef,
  storyOpen,
}: {
  playerRef: React.MutableRefObject<Player | null>;
  storyOpen: boolean;
}) {
  const player = usePlayer();

  const active =
    useRef<History.HistoryRow | null>(null);

  const previous = useRef({
    id: '',
    progress: 0,
    time: Date.now(),
    playing: false,
  });

  const lastSaved = useRef(0);

  useEffect(() => {
    playerRef.current = player;
  });

  const persist = useCallback(() => {
    const row = active.current;

    if (row && row.listened_seconds >= 30) {
      try {
        History.queue(row);

        lastSaved.current =
          row.listened_seconds;
      } catch (error) {
        console.warn(
          'Unable to save local listening history:',
          error
        );
      }
    }
  }, []);

  const reset = useCallback(() => {
    persist();
    active.current = null;
    lastSaved.current = 0;
  }, [persist]);

  useEffect(() => {
    const s = player.currentSong;
    const now = Date.now();
    const old = previous.current;
    const id = s?.id ?? '';
    const delta = player.progress - old.progress;
    const elapsed = Math.max(0, (now - old.time) / 1000);
    const changed = id !== old.id || (
      delta < -2 && player.progress < 2 && old.progress > 5
    );

    if (changed || storyOpen || !s) reset();

    if (s && !storyOpen) {
      const createRow = (startedAt: number): History.HistoryRow => ({
        id: crypto.randomUUID(),
        song_id: s.id,
        song_name: s.title,
        artist: s.artist || '',
        album: s.album || '',
        genre: s.genre,
        release_year: s.year,
        artwork_url: s.albumArt?.startsWith('https://res.cloudinary.com/')
          ? s.albumArt : undefined,
        played_at: new Date(startedAt).toISOString(),
        listened_seconds: 0,
        song_duration: Number.isFinite(s.duration) ? s.duration : 0,
        completed: false,
      });

      if (!changed && old.playing && delta > 0 && delta <= elapsed + 1.5) {
        const interval = eligibleInterval(old.time, now);
        if (interval) {
          const seconds = Math.min(delta, interval.seconds, elapsed + 0.25);
          if (seconds > 0) {
            if (active.current && yearNow(active.current.played_at) !== interval.year) reset();
            if (!active.current) active.current = createRow(interval.start);
            const row = active.current;
            row.listened_seconds += seconds;
            row.completed = s.duration > 0 && player.progress >= s.duration - 1 && isRecordingTime(now);
            if (row.listened_seconds >= 30 && (
              lastSaved.current === 0 || row.listened_seconds - lastSaved.current >= 10 || row.completed
            )) persist();
          }
        }
      }

      if (!isRecordingTime(now)) {
        reset();
      } else if (player.isPlaying) {
        if (active.current && yearNow(active.current.played_at) !== yearNow(now)) reset();
        if (!active.current) active.current = createRow(now);
      }
    }

    if (!player.isPlaying && old.playing) persist();
    previous.current = { id, progress: player.progress, time: now, playing: player.isPlaying && !storyOpen };
  }, [player.currentSong, player.progress, player.isPlaying, storyOpen, persist, reset]);

  useEffect(() => {
    const onHidden = () => {
      if (
        document.visibilityState === 'hidden'
      ) {
        persist();
      }
    };

    window.addEventListener(
      'ab-history-checkpoint',
      persist
    );

    window.addEventListener(
      'pagehide',
      persist
    );

    document.addEventListener(
      'visibilitychange',
      onHidden
    );

    return () => {
      window.removeEventListener(
        'ab-history-checkpoint',
        persist
      );

      window.removeEventListener(
        'pagehide',
        persist
      );

      document.removeEventListener(
        'visibilitychange',
        onHidden
      );

      persist();
    };
  }, [persist]);

  return null;
}

export function WrappedProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { username } = useProfile();

  const playerRef =
    useRef<Player | null>(null);

  const [year, setYear] =
    useState(yearNow);

  const [ready, setReady] =
    useState(available);

  const [done, setDone] =
    useState(false);

  const [story, setStory] =
    useState<
      ReturnType<typeof computeWrapped> | null
    >(null);

  const [error, setError] =
    useState('');

  const [loading, setLoading] =
    useState(false);

  const [loadingMessage, setLoadingMessage] =
    useState('Syncing your listening history…');

  const opening = useRef(false);

  const completing = useRef(false);

  const completedYear = useRef<number | null>(null);

  // Save the current listening checkpoint
  // before uploading pending history.

  const sync = useCallback(async () => {
    window.dispatchEvent(
      new Event('ab-history-checkpoint')
    );

    await History.flush();
  }, []);

  // Refresh the IST calendar in the foreground and on return to the app.
  useEffect(() => {
    const refresh = () => {
      const now = Date.now();
      setYear(yearNow(now));
      setReady(available(now));
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    refresh();
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Existing automatic Netlify synchronization.

  useEffect(() => {
    try { History.removeTestingData(); } catch (e) { console.warn('Listening history cleanup:', e); }
    const upload = () => {
      void sync().catch(e =>
        console.warn(
          'Listening history sync:',
          e
        )
      );
    };

    upload();

    const timer = setInterval(
      upload,
      300000
    );

    window.addEventListener(
      'online',
      upload
    );

    return () => {
      clearInterval(timer);

      window.removeEventListener(
        'online',
        upload
      );
    };
  }, [sync]);

  useEffect(() => {
    if (ready) void sync().catch(e => console.warn('Year-end history sync:', e));
  }, [ready, year, sync]);

  // Retrieve Wrapped completion status.

  useEffect(() => {
    let cancelled = false;

    setDone(ready && completedYear.current === year);

    if (ready) {
      History.status(year)
        .then(value => {
          if (
            !cancelled &&
            completedYear.current !== year
          ) {
            if (value) completedYear.current = year;
            setDone(value);
          }
        })
        .catch(e =>
          console.warn(
            'Wrapped status:',
            e
          )
        );
    }

    if (!ready) {
      setStory(null);
    }

    return () => {
      cancelled = true;
    };
  }, [ready, year]);

  // Open Wrapped and prepare its actual data.

  const open = useCallback(async () => {
    if (opening.current || !ready || !available() || yearNow() !== year) {
      return;
    }

    opening.current = true;

    setError('');

    setLoadingMessage(
      'Syncing your listening history…'
    );

    setLoading(true);

    try {
      await sync();

      setLoadingMessage(
        'Retrieving your year in music…'
      );

      const rows =
        await History.history(year);

      const plays = rows
        .filter(
          r => r.listened_seconds >= 30
        )
        .map(r => ({
          songId: r.song_id,

          title: r.song_name,

          artist: r.artist,

          cover: r.artwork_url ?? '',

          releaseYear: r.release_year,

          startedAt: r.played_at,

          msPlayed:
            r.listened_seconds * 1000,
        }));

      if (!plays.length) {
        throw new Error(
          `No eligible listening history was recorded for ${year}.`
        );
      }

      const player = playerRef.current;

      if (!player) {
        throw new Error(
          'Music library is not ready.'
        );
      }

      setLoadingMessage('Preparing your Wrapped…');

const stats = await loadStory(
  plays,
  year,
  player.songs.map(song => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album,
    cover: song.albumArt ?? '',
    releaseYear: song.year ?? 0,
    audio: song.uri.startsWith('https:')
      ? song.uri
      : '',
  }))
);

      if (!stats.firstPlay) {
        throw new Error(
          'No listening history is available for this year.'
        );
      }

      setLoadingMessage(
        'Your story is ready…'
      );

      // Do not open an expired Wrapped
      // if the year changed while preparing.

      if (
        yearNow() !== year ||
        !available()
      ) {
        return;
      }

      // Prevent normal music and Wrapped
      // background music from overlapping.

      if (playerRef.current?.isPlaying) {
        playerRef.current.togglePlay();
      }

      setStory(stats);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : String(e)
      );
    } finally {
      setLoading(false);

      opening.current = false;
    }
  }, [ready, year, sync]);

  // Save completion only after the final
  // artist card is finished.

  const complete = useCallback(async () => {
    if (
      completing.current ||
      completedYear.current === year ||
      yearNow() !== year || !available()
    ) {
      return;
    }

    completing.current = true;

    try {
      await History.complete(year);
      completedYear.current = year;

      if (yearNow() === year) {
        setDone(true);
      }
    } catch (e) {
      try {
        if (await History.status(year)) {
          completedYear.current = year;
          if (yearNow() === year && available()) {
            setDone(true);
            setError('Wrapped saved locally; cloud sync will retry.');
          }
        } else if (yearNow() === year && available()) {
          setError('Unable to save Wrapped completion.');
        }
      } catch {
        if (yearNow() === year && available()) setError('Unable to confirm Wrapped completion. ' + String(e));
      }
    } finally {
      completing.current = false;
    }
  }, [year]);

  useEffect(() => {
    const close = () => {
      setStory(null);
    };

    window.addEventListener(
      'ab-close-wrapped',
      close
    );

    return () => {
      window.removeEventListener(
        'ab-close-wrapped',
        close
      );
    };
  }, []);

  const value = useMemo(
    () => ({
      ready,
      done,
      year,
      open: () => void open(),
    }),

    [ready, done, year, open]
  );

  return (
    <Context.Provider value={value}>
      <ListeningTracker
        playerRef={playerRef}
        storyOpen={!!story}
      />

      {children}

      {error && (
        <div
          className="absolute bottom-24 left-4 right-4 z-[1000] rounded bg-neutral-800 p-4 text-white"
          onClick={() => setError('')}
        >
          {error} · Dismiss
        </div>
      )}

      {ready && loading && !story && (
        <WrappedLoader
          year={year}
          message={loadingMessage}
        />
      )}

      {ready && story && (
        <div
          id="ab-wrapped-overlay"
          className="absolute inset-0 z-[999] bg-black"
        >
          <Wrapped
            username={username}
            year={year}
            stats={story}
            onExit={() => setStory(null)}
            onComplete={() => void complete()}
          />
        </div>
      )}
    </Context.Provider>
  );
}

export function HomeWrapped() {
  const c = useContext(Context);

  return c.ready && !c.done ? (
    <div className="px-4 pt-4">
      <WrappedCard
        year={c.year}
        onStart={c.open}
      />
    </div>
  ) : null;
}

export function ProfileWrapped({
  onOpen,
}: {
  onOpen?: () => void;
}) {
  const c = useContext(Context);

  return c.ready && c.done ? (
    <button
      type="button"
      className="flex w-full items-center gap-3 rounded-lg px-2 py-3.5 text-left transition-colors hover:bg-white/5 active:bg-white/10"
      onClick={() => {
        onOpen?.();

        c.open();
      }}
    >
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-lime text-ink">
        <Sparkles size={20} />
      </span>

      <span className="block truncate text-sm font-semibold text-white">
        Your {c.year} Wrapped
      </span>
    </button>
  ) : null;
}

// Compatibility with older SettingsScreen imports; no account or sync UI.
export function CloudSync() { return null; }
