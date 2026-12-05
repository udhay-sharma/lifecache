import type { ClaimConfidence } from './confidence';
import { trainedTransition } from './transition-model';
import { inferTransitions } from './inference';
import { groupRecords } from './grouping';
import { distanceMeters, resolveCalendarPlace, resolvePhotoPlace, type ConfirmedPlace } from './places';
import type { Coordinates, PhotoRecord, SourceRecord } from './records';

const conflictRules = { minimumOverlapMs: 60_000, marginMeters: 100, speedKmh: 200 };

export type ConflictLabel = 'Scheduling conflict' | 'Differs from schedule' | 'Possible evidence conflict';
export type Conflict = {
  label: ConflictLabel;
  confidence: ClaimConfidence['level'];
  reason: string;
  sources: [SourceRecord, SourceRecord];
};

type Observation = { record: PhotoRecord; coordinates: Coordinates; time: number };

function compareObservations(a: Observation, b: Observation): Conflict | undefined {
  const seconds = Math.abs(a.time - b.time) / 1000;
  if (seconds === 0) return;
  const meters = distanceMeters(a.coordinates, b.coordinates);
  const adjustedSpeed = Math.max(0, meters - conflictRules.marginMeters) / seconds * 3.6;
  if (adjustedSpeed <= conflictRules.speedKmh) return;
  return {
    label: 'Possible evidence conflict',
    confidence: 'Medium',
    sources: [a.record, b.record],
    reason: 'The same camera recorded locations ' + Math.round(meters) + ' m apart in ' + seconds
      + ' s. After a ' + conflictRules.marginMeters + ' m margin, the implied speed is '
      + Number(adjustedSpeed.toFixed(1)) + ' km/h (threshold ' + conflictRules.speedKmh + ' km/h).',
  };
}

export function reconstructTimeline(records: readonly SourceRecord[], places: readonly ConfirmedPlace[], sample: boolean) {
  const grouped = groupRecords(records, places);
  const flags = new Map<string, Conflict[]>();
  function add(flag: Conflict) {
    for (const source of flag.sources) {
      const existing = flags.get(source.id);
      if (existing) existing.push(flag);
      else flags.set(source.id, [flag]);
    }
  }

  for (const [index, { event, photos }] of grouped.events.entries()) {
    const end = Date.parse(event.end);
    for (let next = index + 1; next < grouped.events.length; next++) {
      const other = grouped.events[next].event;
      const start = Date.parse(other.start);
      if (start >= end) break;
      const overlap = Math.min(end, Date.parse(other.end)) - start;
      if (overlap >= conflictRules.minimumOverlapMs) {
        add({ label: 'Scheduling conflict', confidence: 'High', sources: [event, other],
          reason: 'The two calendar entries overlap for ' + Number((overlap / 60_000).toFixed(2)) + ' min.' });
      }
    }

    const venueId = sample ? event.placeId : resolveCalendarPlace(event.venue, places)?.id;
    if (!venueId) continue;
    for (const { photo } of photos) {
      const record = photo.record;
      if (!record.coordinates) continue;
      const resolved = sample ? undefined : resolvePhotoPlace(record, places);
      const placeId = sample ? record.placeId : resolved?.id;
      if (!placeId || placeId === venueId) continue;
      const name = resolved?.name ?? record.placeName ?? record.title;
      const assumption = photo.time.status === 'assumed' ? ' The timing uses an assumed time zone.' : '';
      add({ label: 'Differs from schedule', confidence: photo.time.status === 'assumed' ? 'Low' : 'Medium', sources: [record, event],
        reason: 'The photo location is ' + name + ' during a calendar entry scheduled at ' + event.venue + '.' + assumption });
    }
  }

  const photos = [
    ...grouped.events.flatMap(({ photos }) => photos.map(({ photo }) => photo)),
    ...grouped.unassigned,
    ...grouped.uncertain.flatMap(({ photo }) => photo ? [photo] : []),
  ];
  const cameras = new Map<string, Observation[]>();
  for (const { record, time } of photos) {
    if (time.status !== 'recorded' || !record.coordinates || !record.deviceId) continue;
    const observation = { record, coordinates: record.coordinates, time: time.milliseconds };
    const previous = cameras.get(record.deviceId) ?? [];
    for (const other of previous) {
      const flag = compareObservations(other, observation);
      if (flag) add(flag);
    }
    previous.push(observation);
    cameras.set(record.deviceId, previous);
  }
  const start = performance.now();
  const gaps = inferTransitions(grouped, flags, places, sample, trainedTransition);
  return { ...grouped, flags, gaps, inferenceMs: performance.now() - start };
}
