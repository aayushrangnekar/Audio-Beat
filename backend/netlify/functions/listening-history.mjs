import { getStore } from '@netlify/blobs';

import {
  createHash,
  timingSafeEqual,
} from 'node:crypto';

const FIRST_WRAPPED_YEAR = 2027;

const IST_OFFSET_MS =
  5.5 * 60 * 60 * 1000;

const headers = {
  'Access-Control-Allow-Origin': '*',

  'Access-Control-Allow-Headers':
    'Authorization, Content-Type',

  'Access-Control-Allow-Methods':
    'GET, POST, OPTIONS',

  'Cache-Control': 'no-store',
};

const respond = (
  body,
  status = 200
) =>
  Response.json(
    body,
    { status, headers }
  );

const hash = value =>
  createHash('sha256')
    .update(value)
    .digest();

function istDate(
  value = Date.now()
) {
  const timestamp =
    typeof value === 'number'
      ? value
      : Date.parse(value);

  return new Date(
    timestamp + IST_OFFSET_MS
  );
}

function yearOf(
  value = Date.now()
) {
  return istDate(value)
    .getUTCFullYear();
}

function recordingStart(year) {
  return (
    Date.UTC(year, 0, 1) -
    IST_OFFSET_MS
  );
}

function recordingEnd(year) {
  return (
    Date.UTC(year, 11, 1) -
    IST_OFFSET_MS
  );
}

function validYear(year) {
  return (
    Number.isInteger(year) &&
    year >= FIRST_WRAPPED_YEAR &&
    year <= yearOf()
  );
}

function eligibleHistory(
  playedAt,
  year
) {
  if (
    typeof playedAt !== 'string'
  ) {
    return false;
  }

  const time = Date.parse(playedAt);

  return (
    Number.isFinite(time) &&

    validYear(year) &&

    yearOf(time) === year &&

    time >= recordingStart(year) &&

    time < recordingEnd(year) &&

    // Small tolerance for device clock differences.

    time <= Date.now() + 60000
  );
}

const text = (
  value,
  limit = 1000
) =>
  typeof value === 'string' &&
  value.length <= limit;

function validRow(row, year) {
  return (
    row &&
    typeof row === 'object' &&

    text(row.id, 100) &&

    /^[a-zA-Z0-9_-]+$/.test(row.id) &&

    text(row.song_id, 1000) &&

    text(row.song_name) &&

    text(row.artist) &&

    text(row.album) &&

    eligibleHistory(
      row.played_at,
      year
    ) &&

    Number.isFinite(
      row.listened_seconds
    ) &&

    row.listened_seconds >= 30 &&

    row.listened_seconds <= 86400 * 7 &&

    Number.isFinite(
      row.song_duration
    ) &&

    row.song_duration >= 0 &&

    typeof row.completed === 'boolean' &&

    (
      row.genre == null ||
      text(row.genre)
    ) &&

    (
      row.release_year == null ||
      Number.isInteger(
        row.release_year
      )
    ) &&

    (
      row.artwork_url == null ||
      (
        text(
          row.artwork_url,
          4000
        ) &&

        /^https:\/\/res\.cloudinary\.com\//.test(
          row.artwork_url
        )
      )
    )
  );
}

export default async request => {
  if (request.method === 'OPTIONS') {
    return new Response(
      null,
      {
        status: 204,
        headers,
      }
    );
  }

  const secret =
    process.env.AUDIO_BEAT_HISTORY_TOKEN;

  if (
    !secret ||
    secret.length < 32
  ) {
    return respond(
      {
        error:
          'History access is not configured.',
      },
      503
    );
  }

  const provided =
    request.headers.get(
      'Authorization'
    ) || '';

  if (
    !timingSafeEqual(
      hash(provided),

      hash(`Bearer ${secret}`)
    )
  ) {
    return respond(
      {
        error:
          'Invalid history access token.',
      },
      401
    );
  }

  const url =
    new URL(request.url);

  const action =
    url.searchParams.get('action');

  if (
    action === 'ping' &&
    request.method === 'GET'
  ) {
    return respond({
      ok: true,
    });
  }

  const year = Number(
    url.searchParams.get('year')
  );

  if (!validYear(year)) {
    return respond(
      {
        error:
          'Invalid or unsupported Wrapped year.',
      },
      400
    );
  }

  try {
    const store = getStore({
      name: 'audio-beat-history',

      consistency: 'strong',
    });

    // ------------------------------------------------
    // SAVE ELIGIBLE LISTENING HISTORY
    // ------------------------------------------------

    if (
      action === 'save' &&
      request.method === 'POST'
    ) {
      const raw =
        await request.text();

      if (raw.length > 600000) {
        return respond(
          {
            error:
              'Batch too large.',
          },
          413
        );
      }

      let rows;

      try {
        rows = JSON.parse(raw);
      } catch {
        return respond(
          {
            error:
              'Invalid JSON.',
          },
          400
        );
      }

      if (
        !Array.isArray(rows) ||

        rows.length < 1 ||

        rows.length > 100 ||

        !rows.every(
          row => validRow(row, year)
        )
      ) {
        return respond(
          {
            error:
              'Invalid history batch or recording period.',
          },
          400
        );
      }

      // Preserve the existing immutable,
      // content-addressed storage structure.

      const digest = hash(
        JSON.stringify(rows)
      ).toString('hex');

      const key =
        `history/${year}/${digest}`;

      await store.setJSON(
        key,
        rows,
        { onlyIfNew: true }
      );

      return respond({
        ok: true,
      });
    }

    // ------------------------------------------------
    // READ ANNUAL LISTENING HISTORY
    // ------------------------------------------------

    if (
      action === 'read' &&
      request.method === 'GET'
    ) {
      const after =
        url.searchParams.get('after') || '';

      const { blobs } =
        await store.list({
          prefix: `history/${year}/`,
        });

      const keys = blobs
        .map(blob => blob.key)
        .sort()
        .filter(key => key > after);

      const page =
        keys.slice(0, 20);

      const batches =
        await Promise.all(
          page.map(key =>
            store.get(
              key,
              { type: 'json' }
            )
          )
        );

      if (
        batches.some(
          batch => !Array.isArray(batch)
        )
      ) {
        throw new Error(
          'History batch unavailable'
        );
      }

      // Apply the annual recording window
      // when reading records as well.

      const rows = batches
        .flat()
        .filter(row =>
          validRow(row, year)
        );

      return respond({
        rows,

        next:
          keys.length > page.length
            ? page.at(-1)
            : null,
      });
    }

    // ------------------------------------------------
    // WRAPPED COMPLETION STATUS
    // ------------------------------------------------

    if (
      action === 'status' &&
      request.method === 'GET'
    ) {
      const status = await store.get(
        `status/${year}`,

        { type: 'json' }
      );

      return respond({
        completed:
          !!status?.completed,
      });
    }

    // ------------------------------------------------
    // MARK WRAPPED AS COMPLETED
    // ------------------------------------------------

    if (
      action === 'complete' &&
      request.method === 'POST'
    ) {
      // Do not allow completion before
      // December 1 of the requested year.

      if (
        Date.now() <
        recordingEnd(year)
      ) {
        return respond(
          {
            error:
              'Wrapped has not been released yet.',
          },
          403
        );
      }

      await store.setJSON(
        `status/${year}`,

        {
          completed: true,

          completed_at:
            new Date().toISOString(),
        },

        {
          onlyIfNew: true,
        }
      );

      return respond({
        ok: true,
      });
    }

    return respond(
      {
        error:
          'Unsupported operation.',
      },
      405
    );

  } catch (error) {
    console.error(
      'Listening history operation failed:',
      error
    );

    return respond(
      {
        error:
          'History storage temporarily unavailable.',
      },
      500
    );
  }
};

export const config = {
  path: '/api/listening-history',
};
