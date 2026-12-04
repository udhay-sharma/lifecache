import { reconstructTimeline, type Conflict } from './conflicts';
import { explainGrouping } from './confidence';
import type { ConfirmedPlace } from './places';
import type { SourceRecord } from './records';

export type Timeline = ReturnType<typeof reconstructTimeline>;
export type SourceChange = { id: string; previousIds: readonly string[]; excluded: boolean };

export function createTimelineCache(records: readonly SourceRecord[], places: readonly ConfirmedPlace[], sample: boolean) {
  const cache = new Map<string, Timeline>();
  return (excludedIds: readonly string[]) => {
    const excluded = new Set(excludedIds);
    const key = JSON.stringify([Intl.DateTimeFormat().resolvedOptions().timeZone, [...excluded].sort()]);
    const cached = cache.get(key);
    if (cached) return cached;
    const result = reconstructTimeline(records.filter((record) => !excluded.has(record.id)), places, sample);
    if (cache.size >= 16) cache.delete(cache.keys().next().value!);
    cache.set(key, result);
    return result;
  };
}

function distinctFlags(timeline: Timeline) {
  const flags = new Map<string, Conflict>();
  for (const list of timeline.flags.values()) {
    for (const flag of list) {
      const key = JSON.stringify([flag.label, ...flag.sources.map((source) => source.id).sort()]);
      flags.set(key, flag);
    }
  }
  return flags;
}

export function describeChanges(before: Timeline, after: Timeline, records: readonly SourceRecord[]) {
  const changes: string[] = [];
  const previous = distinctFlags(before);
  const current = distinctFlags(after);
  for (const [from, to, verb] of [[previous, current, 'Cleared'], [current, previous, 'Added']] as const) {
    for (const [key, flag] of from) {
      if (!to.has(key)) changes.push(verb + ' “' + flag.label + '” for ' + flag.sources.map((s) => s.title).join(' and ') + '.');
    }
  }
  for (const [from, to, verb] of [[before, after, 'Removed'], [after, before, 'Added']] as const) {
    for (const gap of from.gaps.values()) {
      if (to.gaps.get(gap.id)?.label === gap.label) continue;
      const title = gap.label === 'Inferred' ? 'Possible transition' : gap.label;
      const sources = gap.photos.map((photo) => photo.title).join(' and ')
        || records.find((record) => record.id === gap.eventId)?.title;
      changes.push(verb + ' ' + title + (sources ? ' for ' + sources : '') + '.');
    }
  }
  const oldClaims = explainGrouping(before);
  const newClaims = explainGrouping(after);
  const titles = new Map(records.map((record) => [record.id, record.title]));
  for (const [id, claim] of newClaims) {
    const prior = oldClaims.get(id);
    if (!prior || JSON.stringify(prior) === JSON.stringify(claim)) continue;
    const names = claim.sourceIds.slice(1).map((sourceId) => titles.get(sourceId)).filter(Boolean);
    changes.push(titles.get(id) + ' · ' + claim.level + ' confidence. ' + claim.reason
      + (names.length ? ' (' + names.join(', ') + ')' : ''));
  }
  return changes;
}
