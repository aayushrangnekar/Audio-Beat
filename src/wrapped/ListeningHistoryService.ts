import {
  FIRST_WRAPPED_YEAR,
  isEligibleHistory,
  yearOf,
} from "./WrappedSchedule";

export { yearOf };

export type HistoryRow = {
  id: string;
  song_id: string;
  song_name: string;
  artist: string;
  album: string;
  genre?: string;
  release_year?: number;
  artwork_url?: string;
  played_at: string;
  listened_seconds: number;
  song_duration: number;
  completed: boolean;
};

/*
 * Configure these values in a local .env file.
 *
 * VITE_AUDIO_BEAT_HISTORY_BASE should contain the
 * listening-history API endpoint.
 *
 * VITE_AUDIO_BEAT_HISTORY_TOKEN should contain the
 * private access token for that endpoint.
 *
 * Never commit the real .env file or token to GitHub.
 */

const BASE =
  import.meta.env.VITE_AUDIO_BEAT_HISTORY_BASE?.trim() || "";

const TOKEN =
  import.meta.env.VITE_AUDIO_BEAT_HISTORY_TOKEN?.trim() || "";

const QUEUE = "ab-netlify-history-pending-v1";
const LOCAL = "ab-netlify-history-local-v1";
const COMPLETION_PENDING =
  "ab-netlify-completion-pending-v1";

function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(
        localStorage.getItem(key) || "null"
      ) ?? fallback
    );
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  localStorage.setItem(
    key,
    JSON.stringify(value)
  );
}

function validRow(row: HistoryRow): boolean {
  return (
    !!row &&
    typeof row.id === "string" &&
    Number.isFinite(row.listened_seconds) &&
    row.listened_seconds >= 30 &&
    isEligibleHistory(row.played_at)
  );
}

export function removeTestingData(): void {
  const pending = read<
    Record<string, HistoryRow>
  >(QUEUE, {});

  let changed = false;

  for (const [id, row] of Object.entries(pending)) {
    if (!validRow(row)) {
      delete pending[id];
      changed = true;
    }
  }

  if (changed) {
    save(QUEUE, pending);
  }

  for (const key of [LOCAL, COMPLETION_PENDING]) {
    const values = read<
      Record<string, boolean>
    >(key, {});

    let statusChanged = false;

    for (const year of Object.keys(values)) {
      const numericYear = Number(year);

      if (
        !Number.isInteger(numericYear) ||
        numericYear < FIRST_WRAPPED_YEAR
      ) {
        delete values[year];
        statusChanged = true;
      }
    }

    if (statusChanged) {
      save(key, values);
    }
  }
}

async function api(
  action: string,
  year?: number,
  body?: unknown,
  after?: string,
  token = TOKEN
) {
  if (!BASE) {
    throw new Error(
      "History backend URL is not configured in this build."
    );
  }

  if (!token) {
    throw new Error(
      "History backend token is not configured in this build."
    );
  }

  const params = new URLSearchParams({ action });

  if (year !== undefined) {
    params.set("year", String(year));
  }

  if (after) {
    params.set("after", after);
  }

  const response = await fetch(
    `${BASE}?${params.toString()}`,
    {
      method:
        body === undefined
          ? "GET"
          : "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined
          ? {}
          : {
              "Content-Type": "application/json",
            }),
      },
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    }
  );

  const raw = await response.text();

  if (!response.ok) {
    let message =
      `History request failed (${response.status})`;

    try {
      message =
        JSON.parse(raw).error || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return raw ? JSON.parse(raw) : null;
}

export function queue(row: HistoryRow): void {
  if (!validRow(row)) {
    return;
  }

  const pending = read<
    Record<string, HistoryRow>
  >(QUEUE, {});

  const old = pending[row.id];

  if (
    old &&
    old.listened_seconds > row.listened_seconds
  ) {
    pending[row.id] = {
      ...old,
      completed:
        old.completed || row.completed,
    };
  } else {
    pending[row.id] = {
      ...row,
      completed:
        row.completed || !!old?.completed,
    };
  }

  save(QUEUE, pending);
}

let flight: Promise<void> | null = null;

export function flush(): Promise<void> {
  if (flight) {
    return flight;
  }

  flight = (async () => {
    removeTestingData();

    const snapshot = Object.values(
      read<Record<string, HistoryRow>>(
        QUEUE,
        {}
      )
    ).filter(validRow);

    const completionYears = Object.keys(
      read<Record<string, boolean>>(
        COMPLETION_PENDING,
        {}
      )
    );

    if (
      snapshot.length === 0 &&
      completionYears.length === 0
    ) {
      return;
    }

    if (!BASE || !TOKEN) {
      throw new Error(
        "History backend is not configured in this build."
      );
    }

    const groups = new Map<
      number,
      HistoryRow[]
    >();

    for (const row of snapshot) {
      const year = yearOf(row.played_at);
      const group = groups.get(year) ?? [];

      group.push(row);
      groups.set(year, group);
    }

    for (const [year, rows] of groups) {
      for (let i = 0; i < rows.length; i += 100) {
        const batch = rows.slice(i, i + 100);

        await api("save", year, batch);

        const current = read<
          Record<string, HistoryRow>
        >(QUEUE, {});

        for (const row of batch) {
          if (
            JSON.stringify(current[row.id]) ===
            JSON.stringify(row)
          ) {
            delete current[row.id];
          }
        }

        save(QUEUE, current);
      }
    }

    for (const yearText of Object.keys(
      read<Record<string, boolean>>(
        COMPLETION_PENDING,
        {}
      )
    )) {
      const year = Number(yearText);

      if (
        !Number.isInteger(year) ||
        year < FIRST_WRAPPED_YEAR
      ) {
        continue;
      }

      await api("complete", year, {});

      const pending = read<
        Record<string, boolean>
      >(COMPLETION_PENDING, {});

      delete pending[yearText];
      save(COMPLETION_PENDING, pending);
    }
  })().finally(() => {
    flight = null;
  });

  return flight;
}

export async function history(
  year: number
): Promise<HistoryRow[]> {
  if (
    !Number.isInteger(year) ||
    year < FIRST_WRAPPED_YEAR
  ) {
    return [];
  }

  const merged = new Map<string, HistoryRow>();

  function add(row: HistoryRow): void {
    if (
      !validRow(row) ||
      !isEligibleHistory(row.played_at, year)
    ) {
      return;
    }

    const old = merged.get(row.id);

    if (
      !old ||
      row.listened_seconds >= old.listened_seconds
    ) {
      merged.set(row.id, {
        ...row,
        completed:
          row.completed || !!old?.completed,
      });
    } else if (row.completed) {
      old.completed = true;
    }
  }

  let after: string | undefined;

  do {
    const page = await api(
      "read",
      year,
      undefined,
      after
    );

    for (const row of page.rows as HistoryRow[]) {
      add(row);
    }

    after = page.next || undefined;
  } while (after);

  for (const row of Object.values(
    read<Record<string, HistoryRow>>(
      QUEUE,
      {}
    )
  )) {
    add(row);
  }

  return [...merged.values()].sort(
    (first, second) =>
      Date.parse(first.played_at) -
      Date.parse(second.played_at)
  );
}

export async function status(
  year: number
): Promise<boolean> {
  if (
    !Number.isInteger(year) ||
    year < FIRST_WRAPPED_YEAR
  ) {
    return false;
  }

  const local = read<
    Record<string, boolean>
  >(LOCAL, {});

  if (local[year] === true) {
    return true;
  }

  const result = await api("status", year);

  if (result?.completed) {
    local[year] = true;
    save(LOCAL, local);
    return true;
  }

  return false;
}

export async function complete(
  year: number
): Promise<void> {
  if (
    !Number.isInteger(year) ||
    year < FIRST_WRAPPED_YEAR
  ) {
    return;
  }

  const local = read<
    Record<string, boolean>
  >(LOCAL, {});

  local[year] = true;
  save(LOCAL, local);

  const pending = read<
    Record<string, boolean>
  >(COMPLETION_PENDING, {});

  pending[year] = true;
  save(COMPLETION_PENDING, pending);

  if (flight) {
    await flight;
  }

  await flush();
}
