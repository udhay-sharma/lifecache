import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { createTimelineCache, type SourceChange } from './exclusions';
import { confirmPlace, type ConfirmedPlace } from './places';
import type { SourceRecord } from './records';

type Session = {
  resetVersion: number;
  day: Date;
  excludedIds: readonly string[];
  change?: SourceChange;
  records: readonly SourceRecord[];
  places: readonly ConfirmedPlace[];
  mode: 'personal' | 'sample';
  status: 'idle' | 'building' | 'ready' | 'error';
};

type Action =
  | { type: 'reset' }
  | { type: 'start'; mode: Session['mode']; day?: Date; records?: Session['records'] }
  | { type: 'setExcluded'; id: string; excluded: boolean }
  | { type: 'selectDay'; day: Date }
  | { type: 'replaceSource'; kind: SourceRecord['kind']; records: Session['records'] }
  | { type: 'setStatus'; status: Session['status'] }
  | { type: 'correctOffset'; id: string; offset?: string }
  | { type: 'confirmPlace'; photoId: string; venue: string };

function localDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function initialSession(): Session {
  return { resetVersion: 0, day: localDay(), excludedIds: [], records: [], places: [], mode: 'personal', status: 'idle' };
}

function updateSession(state: Session, action: Action): Session {
  switch (action.type) {
    case 'reset':
      return { ...initialSession(), resetVersion: state.resetVersion + 1 };
    case 'start':
      return {
        resetVersion: state.resetVersion,
        day: localDay(action.day),
        excludedIds: [], change: undefined,
        mode: action.mode,
        records: [...(action.records ?? [])],
        places: state.places,
        status: 'idle',
      };
    case 'setExcluded': {
      if (!state.records.some((record) => record.id === action.id)
        || state.excludedIds.includes(action.id) === action.excluded) return state;
      return {
        ...state,
        excludedIds: action.excluded ? [...state.excludedIds, action.id] : state.excludedIds.filter((id) => id !== action.id),
        change: { id: action.id, excluded: action.excluded, previousIds: state.excludedIds },
      };
    }
    case 'selectDay': {
      const day = localDay(action.day);
      if (day.getTime() === state.day.getTime()) return state;
      return {
        ...state,
        day,
        excludedIds: [], change: undefined,
        records: state.records.filter((record) => record.kind !== 'calendar'),
        status: 'idle',
      };
    }
    case 'replaceSource':
      return {
        ...state,
        change: undefined,
        excludedIds: state.excludedIds.filter((id) => state.records.some((record) => record.id === id && record.kind !== action.kind)),
        records: [...state.records.filter((record) => record.kind !== action.kind), ...action.records],
        status: 'idle',
      };
    case 'correctOffset':
      return { ...state, change: undefined, records: state.records.map((record) =>
        record.kind === 'photo' && record.id === action.id ? { ...record, selectedOffset: action.offset } : record) };
    case 'confirmPlace': {
      const photo = state.records.find((record) => record.id === action.photoId);
      if (state.mode !== 'personal' || photo?.kind !== 'photo' || !photo.coordinates) return state;
      const places = confirmPlace(state.places, photo.coordinates, action.venue);
      return places === state.places ? state : { ...state, places, change: undefined };
    }
    case 'setStatus':
      return { ...state, status: action.status };
  }
}

const SessionContext = createContext<{
  state: Session;
  dispatch: React.Dispatch<Action>;
  getTimeline: ReturnType<typeof createTimelineCache>;
} | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(updateSession, undefined, initialSession);

  const getTimeline = useMemo(() => createTimelineCache(state.records, state.places, state.mode === 'sample'),
    [state.records, state.places, state.mode]);

  return (
    <SessionContext.Provider value={{ state, dispatch, getTimeline }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is missing.');
  return session;
}
