import type { Conflict } from './conflicts';
import type { groupRecords } from './grouping';
import { distanceMeters, resolvePhotoPlace, type ConfirmedPlace } from './places';
import type { PhotoRecord } from './records';

type Groups = ReturnType<typeof groupRecords>;
type Observation = Groups['events'][number]['photos'][number];

export type Transition = {
  id: string;
  eventId: string;
  label: 'Inferred' | 'Insufficient evidence';
  reason: string;
  photos: PhotoRecord[];
  bounds?: readonly [number, number];
  modelVersion?: string;
};

export type TransitionFeatures = {
  elapsedMinutes: number;
  distanceMeters?: number;
  placeMatches: number;
};

export type TransitionMethod = ((features: TransitionFeatures) => boolean) & { modelVersion?: string };

// A confirmed venue match anchors the pair to its outing.
export const transitionRules: TransitionMethod = ({ placeMatches }) => placeMatches > 0;

function evaluatePair(
  first: Observation, last: Observation, places: readonly ConfirmedPlace[], sample: boolean,
  flags: ReadonlyMap<string, Conflict[]>, otherTimes: readonly number[], method: TransitionMethod,
): Pick<Transition, 'label' | 'reason' | 'bounds' | 'modelVersion'> {
  const a = first.photo;
  const b = last.photo;
  function insufficient(reason: string) {
    return { label: 'Insufficient evidence' as const, reason };
  }
  if (a.time.status !== 'recorded' || b.time.status !== 'recorded') {
    return insufficient('Both photos need a capture time with a known offset to bound a move.');
  }
  const start = a.time.milliseconds;
  const end = b.time.milliseconds;
  const elapsedMinutes = (end - start) / 60_000;
  if (elapsedMinutes < 5 || elapsedMinutes > 60) {
    return insufficient('The recorded times fall outside the 5–60 minute window for a possible move.');
  }
  if (otherTimes.some((time) => start < time && time < end)) {
    return insufficient('Another timed record falls between these photos.');
  }
  if ([a, b].some(({ record }) => flags.get(record.id)?.some((flag) => flag.label === 'Possible evidence conflict'))) {
    return insufficient('A possible evidence conflict affects a supporting photo.');
  }
  const place = (record: PhotoRecord) => sample
    ? { id: record.placeId, name: record.placeName }
    : resolvePhotoPlace(record, places);
  const from = place(a.record);
  const to = place(b.record);
  if (!from?.id || !to?.id || from.id === to.id) {
    return insufficient('Two distinct confirmed photo locations are needed to suggest a move.');
  }
  const supported = method({
    elapsedMinutes,
    distanceMeters: a.record.coordinates && b.record.coordinates
      ? distanceMeters(a.record.coordinates, b.record.coordinates) : undefined,
    placeMatches: Number(first.match === 'place') + Number(last.match === 'place'),
  });
  if (!supported) return {
    ...insufficient('The two observations provide too little support for a move during this outing.'),
    modelVersion: method.modelVersion,
  };
  return {
    label: 'Inferred', bounds: [start, end], modelVersion: method.modelVersion,
    reason: from.name && to.name
      ? 'The photos suggest a possible move from ' + from.name + ' to ' + to.name + ' between their capture times.'
      : 'The photos suggest a possible move between their two confirmed locations.',
  };
}

export function inferTransitions(
  grouped: Groups, flags: ReadonlyMap<string, Conflict[]>, places: readonly ConfirmedPlace[],
  sample: boolean, method: TransitionMethod = transitionRules,
) {
  const gaps = new Map<string, Transition>();
  const photoTimes = [
    ...grouped.events.flatMap(({ photos }) => photos.map(({ photo }) => photo.time.milliseconds)),
    ...grouped.unassigned.map(({ time }) => time.milliseconds),
    ...grouped.uncertain.map(({ photo }) => photo?.time.milliseconds),
  ].filter((time): time is number => time !== undefined);

  for (const { event, photos } of grouped.events) {
    const otherTimes = [...photoTimes, ...grouped.events.filter((group) => group.event.id !== event.id)
      .flatMap(({ event }) => [Date.parse(event.start), Date.parse(event.end)])];
    if (photos.length < 2) {
      const sources = photos.map(({ photo }) => photo.record);
      const id = JSON.stringify([event.id, ...sources.map((source) => source.id)]);
      gaps.set(id, { id, eventId: event.id, photos: sources, label: 'Insufficient evidence',
        reason: sources.length ? 'Only one active photo supports this outing. A second observation is needed to bound a move.'
          : 'There are no active photos linked to this outing to bound a move.' });
      continue;
    }
    for (let i = 1; i < photos.length; i++) {
      const first = photos[i - 1];
      const last = photos[i];
      const id = JSON.stringify([event.id, first.photo.record.id, last.photo.record.id]);
      gaps.set(id, { id, eventId: event.id, photos: [first.photo.record, last.photo.record],
        ...evaluatePair(first, last, places, sample, flags, otherTimes, method) });
    }
  }
  return gaps;
}
