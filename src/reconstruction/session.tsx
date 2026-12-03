import { createContext, useContext, useReducer, type ReactNode } from 'react';

import { confirmPlace, type ConfirmedPlace } from './places';
import type { SourceRecord } from './records';

type Session = {
  day: Date;
  records: readonly SourceRecord[];
  places: readonly ConfirmedPlace[];
  mode: 'personal' | 'sample';
  status: 'idle' | 'building' | 'ready' | 'error';
};

type Action =
  | { type: 'start'; mode: Session['mode']; day?: Date; records?: Session['records'] }
  | { type: 'selectDay'; day: Date }
  | { type: 'replaceSource'; kind: SourceRecord['kind']; records: Session['records'] }
  | { type: 'setStatus'; status: Session['status'] }
  | { type: 'confirmPlace'; photoId: string; venue: string };

function localDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function initialSession(): Session {
  return { day: localDay(), records: [], places: [], mode: 'personal', status: 'idle' };
}

function updateSession(state: Session, action: Action): Session {
  switch (action.type) {
    case 'start':
      return {
        day: localDay(action.day),
        mode: action.mode,
        records: action.records ?? [],
        places: state.places,
        status: 'idle',
      };
    case 'selectDay': {
      const day = localDay(action.day);
      if (day.getTime() === state.day.getTime()) return state;
      return {
        ...state,
        day,
        records: state.records.filter((record) => record.kind !== 'calendar'),
        status: 'idle',
      };
    }
    case 'replaceSource':
      return {
        ...state,
        records: [...state.records.filter((record) => record.kind !== action.kind), ...action.records],
        status: 'idle',
      };
    case 'confirmPlace': {
      const photo = state.records.find((record) => record.id === action.photoId);
      if (state.mode !== 'personal' || photo?.kind !== 'photo' || !photo.coordinates) return state;
      const places = confirmPlace(state.places, photo.coordinates, action.venue);
      return places === state.places ? state : { ...state, places };
    }
    case 'setStatus':
      return { ...state, status: action.status };
  }
}

const SessionContext = createContext<{
  state: Session;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(updateSession, undefined, initialSession);

  return (
    <SessionContext.Provider value={{ state, dispatch }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is missing.');
  return session;
}
