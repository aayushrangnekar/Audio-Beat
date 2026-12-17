interface AudioDbArtist {
  strArtist?: string | null;
  strArtistThumb?: string | null;
  strArtistWideThumb?: string | null;
  strArtistFanart?: string | null;
  strArtistFanart2?: string | null;
  strArtistFanart3?: string | null;
}

interface AudioDbResponse {
  artists?: AudioDbArtist[] | null;
}

interface CachedArtistImage {
  image: string | null;
  expiresAt: number;
}

const CACHE_PREFIX = "music-player-artist-image:";
const SUCCESS_CACHE_MS = 30 * 24 * 60 * 60 * 1000;
const MISSING_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const REQUEST_SPACING_MS = 2100;
const TRANSIENT_RETRY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

const inFlightRequests = new Map<string, Promise<string | null>>();
const retryAfter = new Map<string, number>();
let nextRequestTime = 0;
let rateLimitedUntil = 0;
let requestQueue: Promise<void> = Promise.resolve();

function normaliseName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

function getCacheKey(name: string): string {
  return `${CACHE_PREFIX}${encodeURIComponent(name.toLocaleLowerCase())}`;
}

function readCacheEntry(name: string): CachedArtistImage | undefined {
  try {
    const raw = localStorage.getItem(getCacheKey(name));
    if (!raw) return undefined;
    const cached = JSON.parse(raw) as CachedArtistImage;
    if (!cached || !Number.isFinite(cached.expiresAt)) return undefined;
    if (cached.image !== null && typeof cached.image !== "string") return undefined;
    return cached;
  } catch {
    return undefined;
  }
}

function readCache(name: string): string | null | undefined {
  const cached = readCacheEntry(name);
  if (!cached || cached.expiresAt <= Date.now()) return undefined;
  return cached.image;
}

function writeCache(name: string, image: string | null): void {
  try {
    localStorage.setItem(getCacheKey(name), JSON.stringify({
      image,
      expiresAt: Date.now() + (image ? SUCCESS_CACHE_MS : MISSING_CACHE_MS),
    } satisfies CachedArtistImage));
  } catch {
    // Ignore unavailable/full localStorage.
  }
}

function chooseImage(artist: AudioDbArtist): string | null {
  return [
    artist.strArtistThumb,
    artist.strArtistWideThumb,
    artist.strArtistFanart,
    artist.strArtistFanart2,
    artist.strArtistFanart3,
  ].find((value): value is string =>
    typeof value === "string" && /^https?:\/\//i.test(value.trim())
  )?.trim() ?? null;
}

function getRetryDelay(response: Response): number {
  const header = response.headers.get("Retry-After");
  if (header) {
    const seconds = Number(header);
    const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
    if (Number.isFinite(delay)) return Math.max(TRANSIENT_RETRY_MS, delay);
  }
  return TRANSIENT_RETRY_MS;
}

async function fetchArtistImage(name: string): Promise<string | null> {
  const key = name.toLocaleLowerCase();
  // Recheck cooldown after waiting for earlier requests.
  if (Date.now() < rateLimitedUntil || Date.now() < (retryAfter.get(key) ?? 0)) return null;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  const wait = Math.max(0, nextRequestTime - Date.now());
  if (wait) await new Promise<void>((resolve) => window.setTimeout(resolve, wait));
  nextRequestTime = Date.now() + REQUEST_SPACING_MS;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://www.theaudiodb.com/api/v1/json/123/search.php?s=${encodeURIComponent(name)}`,
      { signal: controller.signal }
    );
    if (response.status === 429) {
      rateLimitedUntil = Math.max(rateLimitedUntil, Date.now() + getRetryDelay(response));
      return null;
    }
    if (!response.ok) throw new Error(`Artist request failed: ${response.status}`);
    const data = await response.json() as AudioDbResponse;
    if (!data || !(data.artists === null || Array.isArray(data.artists))) {
      throw new Error("Invalid artist response");
    }
    const artists = data.artists ?? [];
    const exact = artists.filter((artist) =>
      typeof artist?.strArtist === "string" &&
      normaliseName(artist.strArtist).localeCompare(name, undefined, { sensitivity: "base" }) === 0
    );
    // Never attach the first unrelated search result to an artist.
    const image = exact.map(chooseImage).find((value): value is string => Boolean(value)) ?? null;
    writeCache(name, image);
    retryAfter.delete(key);
    return image;
  } finally {
    window.clearTimeout(timeout);
  }
}

export const ArtistImageService = {
  getLastKnownImage(rawName: string): string | null {
    return readCacheEntry(normaliseName(rawName))?.image ?? null;
  },

  invalidateImage(rawName: string, expectedImage?: string): void {
    const name = normaliseName(rawName);
    const cached = readCacheEntry(name);
    if (expectedImage && cached?.image !== expectedImage) return;
    try { localStorage.removeItem(getCacheKey(name)); } catch { /* Storage unavailable. */ }
    retryAfter.set(name.toLocaleLowerCase(), Date.now() + TRANSIENT_RETRY_MS);
  },

  async getArtistImage(rawName: string): Promise<string | null> {
    const name = normaliseName(rawName);
    const key = name.toLocaleLowerCase();
    if (!name || key === "unknown artist" || key === "<unknown>" || key === "various artists") return null;
    const cached = readCache(name);
    if (cached !== undefined) return cached;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return readCacheEntry(name)?.image ?? null;
    }
    const existing = inFlightRequests.get(key);
    if (existing) return existing;
    if (Date.now() < rateLimitedUntil || Date.now() < (retryAfter.get(key) ?? 0)) return null;
    // Queue requests rather than reserving future time slots before a 429 arrives.
    const request = requestQueue.then(() => fetchArtistImage(name))
      .catch((error) => {
        retryAfter.set(key, Date.now() + TRANSIENT_RETRY_MS);
        console.warn(`Unable to load artist image for "${name}":`, error);
        return null;
      })
      .finally(() => inFlightRequests.delete(key));
    requestQueue = request.then(() => undefined, () => undefined);
    inFlightRequests.set(key, request);
    return request;
  },
};
