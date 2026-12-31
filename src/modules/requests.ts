/** Wikimedia allows 200 requests per minute when the User-Agent contains a contact, and 10 without one.
 * Use for all 'User-Agent' headers across requests regardless of provider.
 */
export const contactHeader = (): Record<string, string> => {
  const contact = process.env.WIKIMEDIA_CONTACT;
  return contact ? { 'User-Agent': `science-shorts/0.1 (${contact})` } : {};
}

/** At most this many media downloads and remote ffmpeg reads run at the same time, so that one review does not send a burst. */
const MAX_PARALLEL_MEDIA_REQUESTS = 2;
/** Waits before each retry of a request that the server refused with HTTP 429. After the last wait, the error is thrown. */
const RATE_LIMIT_RETRY_DELAYS_MS = [5_000, 15_000, 45_000];

let runningMediaRequests = 0;
const waitingMediaRequests: (() => void)[] = [];

async function takeMediaRequestSlot(): Promise<void> {
  if (runningMediaRequests < MAX_PARALLEL_MEDIA_REQUESTS) {
    runningMediaRequests++;
    return;
  }
  // The released slot is handed straight to the next waiting request, so the running count does not change.
  await new Promise<void>((resolve) => waitingMediaRequests.push(resolve));
}

function releaseMediaRequestSlot(): void {
  const next = waitingMediaRequests.shift();
  if (next) next();
  else runningMediaRequests--;
}

const isRateLimitError = (error: unknown): boolean => /\b429\b/.test(error instanceof Error ? error.message : String(error));

/**
 * Runs a request for media bytes, such as a download or an ffmpeg read of a URL, when one of the shared slots is free.
 * A request refused with HTTP 429 is repeated after a wait, and it keeps its slot while it waits, so every other request slows down too.
 * Do not call mediaRequest inside another mediaRequest, because the inner call can wait forever for a slot.
 */
export async function mediaRequest<T>(request: () => Promise<T>): Promise<T> {
  await takeMediaRequestSlot();
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await request();
      } catch (error) {
        const delay = RATE_LIMIT_RETRY_DELAYS_MS[attempt];
        if (delay === undefined || !isRateLimitError(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  } finally {
    releaseMediaRequestSlot();
  }
}
