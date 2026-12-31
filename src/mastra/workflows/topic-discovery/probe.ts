import { catalogKey } from '../../../modules/providers/catalog';
import type { MediaProvider, Orientation } from '../../../modules/providers/base/types';
import type { VisualProbe } from '../../../modules/store';

const QUERIES_PER_SUBJECT = 2;

/** Counts the different media items that the providers find for the subjects of a topic. */
export async function probeVisuals(
  subjects: { queries: string[]; organism?: string }[],
  options: { providers: MediaProvider[]; orientation: Orientation; preferVideo: boolean; limit: number },
): Promise<VisualProbe> {
  const found = new Set<string>();
  const queries: string[] = [];
  const searches: Promise<void>[] = [];

  for (const subject of subjects) {
    for (const query of subject.queries.slice(0, QUERIES_PER_SUBJECT)) {
      if (!queries.includes(query)) queries.push(query);
      for (const provider of options.providers) {
        searches.push(
          provider
            .search({
              query,
              organism: subject.organism,
              limit: options.limit,
              orientation: options.orientation,
              preferVideo: options.preferVideo,
            })
            .then((candidates) => {
              for (const candidate of candidates) found.add(catalogKey(candidate));
            })
            // A provider that fails is the same as a provider that finds nothing, so one outage does not stop the probe.
            .catch(() => undefined),
        );
      }
    }
  }

  await Promise.all(searches);
  return { candidates: found.size, queries };
}
