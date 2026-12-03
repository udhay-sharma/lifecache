import type { Coordinates, PhotoRecord, SourceRecord } from './records';

const placeRadiusMeters = 75;
const earthRadiusMeters = 6_371_000;

export type ConfirmedPlace = {
  id: string;
  name: string;
  aliases: readonly string[];
  coordinates: Coordinates;
  radiusMeters: number;
};

const venueKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const radians = (degrees: number) => degrees * Math.PI / 180;

function distanceMeters(a: Coordinates, b: Coordinates) {
  const latitude = Math.sin(radians(b.latitude - a.latitude) / 2);
  const longitude = Math.sin(radians(b.longitude - a.longitude) / 2);
  const chord = latitude * latitude
    + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * longitude * longitude;
  return 2 * earthRadiusMeters * Math.asin(Math.min(1, Math.sqrt(chord)));
}

export function nearbyPlaces(coordinates: Coordinates, places: readonly ConfirmedPlace[]) {
  return places.filter((place) => distanceMeters(coordinates, place.coordinates) <= place.radiusMeters);
}

export function resolvePhotoPlace(photo: PhotoRecord, places: readonly ConfirmedPlace[]) {
  if (!photo.coordinates) return undefined;
  const matches = nearbyPlaces(photo.coordinates, places);
  return matches.length === 1 ? matches[0] : undefined;
}

export function resolveCalendarPlace(venue: string | undefined, places: readonly ConfirmedPlace[]) {
  const key = venueKey(venue ?? '');
  if (!key) return undefined;

  const matches = places.filter((place) => place.aliases.some((alias) => venueKey(alias) === key));
  return matches.length === 1 ? matches[0] : undefined;
}

export function confirmPlace(
  places: readonly ConfirmedPlace[],
  coordinates: Coordinates,
  venue: string,
): readonly ConfirmedPlace[] {
  const name = venue.trim();
  const key = venueKey(name);
  if (!key) return places;

  const nearby = nearbyPlaces(coordinates, places);
  if (nearby.length > 1) return places;

  const existing = nearby[0];
  if (existing) {
    if (existing.aliases.some((alias) => venueKey(alias) === key)) return places;
    return places.map((place) => place.id === existing.id
      ? { ...place, aliases: [...place.aliases, name] }
      : place);
  }

  return [...places, {
    id: 'place:' + (places.length + 1),
    name,
    aliases: [name],
    coordinates,
    radiusMeters: placeRadiusMeters,
  }];
}

export function calendarVenueSuggestions(photo: PhotoRecord, records: readonly SourceRecord[]) {
  const capturedAt = photo.capturedAt;
  if (!capturedAt) return [];

  // For suggestions only, an offset-free clock uses the phone's local time.
  const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(capturedAt);
  const time = Date.parse(hasOffset ? capturedAt : capturedAt + (photo.sourceOffset ?? ''));
  if (!Number.isFinite(time)) return [];

  const venues = new Map<string, string>();
  for (const record of records) {
    if (record.kind !== 'calendar' || record.allDay || !record.venue?.trim()) continue;
    if (Date.parse(record.start) <= time && time < Date.parse(record.end)) {
      venues.set(venueKey(record.venue), record.venue.trim());
    }
  }
  return [...venues.values()];
}
