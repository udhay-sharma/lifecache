import type { ImageSource } from 'expo-image';

type Coordinates = {
  latitude: number;
  longitude: number;
};

type PhotoRecord = {
  kind: 'photo';
  id: string;
  sourceRef: string;
  title: string;
  capturedAt?: string;
  captureTimeRaw?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  stableSourceId?: boolean;
  contentHash?: string;
  sourceOffset?: string;
  selectedOffset?: string;
  rawCoordinates?: Coordinates;
  coordinates?: Coordinates;
  placeId?: string;
  placeName?: string;
  image?: ImageSource;
  deviceId?: string;
};

type CalendarRecord = {
  kind: 'calendar';
  id: string;
  sourceRef: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  venue?: string;
  placeId?: string;
};

export type SourceRecord = PhotoRecord | CalendarRecord;
export type { CalendarRecord, Coordinates, PhotoRecord };
