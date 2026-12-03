import type { CalendarRecord, PhotoRecord, SourceRecord } from './records';

const station = {
  id: 'station-square',
  name: 'Station Square',
  coordinates: { latitude: 12.9716, longitude: 77.5946 },
};

const market = {
  id: 'market-square',
  name: 'Market Square',
  coordinates: { latitude: 12.9797, longitude: 77.5946 },
};

const offset = '+05:30';
const sampleTime = (clock: string) => '2026-11-21T' + clock + ':00' + offset;

function photo(
  id: string,
  title: string,
  clock: string,
  extras: Partial<PhotoRecord> = {},
): PhotoRecord & { capturedAt: string } {
  return {
    kind: 'photo',
    id,
    sourceRef: 'sample:photo:' + id,
    title,
    sourceOffset: offset,
    ...extras,
    capturedAt: extras.capturedAt ?? sampleTime(clock),
  };
}

function entry(
  id: string,
  title: string,
  start: string,
  end: string,
  venue?: string,
  placeId?: string,
): CalendarRecord {
  return {
    kind: 'calendar',
    id,
    sourceRef: 'sample:calendar:' + id,
    title,
    start: sampleTime(start),
    end: sampleTime(end),
    venue,
    placeId,
  };
}

const stationPhoto = photo('station-photo', 'Station Square photo', '14:18', {
  placeId: station.id,
  placeName: station.name,
  coordinates: station.coordinates,
  image: require('../../assets/sample/station-square.png'),
});

const marketPhoto = photo('market-photo', 'Market Square photo', '14:41', {
  placeId: market.id,
  placeName: market.name,
  coordinates: market.coordinates,
  image: require('../../assets/sample/market-square.png'),
});

const earlierPhoto = photo('earlier-photo', 'Earlier photo', '12:10', {
  image: require('../../assets/sample/earlier.png'),
});

export const sampleDay = {
  title: 'Saturday photo walk',
  records: [
    entry('photo-walk', 'Photo walk', '14:00', '14:45', station.name, station.id),
    stationPhoto,
    marketPhoto,
    earlierPhoto,
    stationPhoto,
  ] satisfies readonly SourceRecord[],
};

export function loadSampleDay() {
  return { day: new Date(2026, 10, 21), records: sampleDay.records };
}

export const reconstructionCases = {
  calendarOverlap: [
    entry('overlap-a', 'First commitment', '09:00', '09:40'),
    entry('overlap-b', 'Second commitment', '09:30', '10:00'),
  ],
  ambiguousGrouping: [
    entry('ambiguous-a', 'Morning activity', '10:00', '11:00'),
    entry('ambiguous-b', 'Second activity', '10:30', '11:30'),
    photo('ambiguous-photo', 'Unlabelled photo', '10:45'),
  ],
  contradictoryPhotos: [
    photo('conflict-a', 'First observation', '16:00', {
      coordinates: { latitude: 12.9716, longitude: 77.5946 },
      deviceId: 'sample-camera',
    }),
    photo('conflict-b', 'Second observation', '16:00', {
      capturedAt: '2026-11-21T16:00:30+05:30',
      coordinates: { latitude: 12.99858, longitude: 77.5946 },
      deviceId: 'sample-camera',
    }),
  ],
};
