import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

function createEntranceClaim() {
  let claimed = false;
  const listeners = new Set<() => void>();
  return {
    isClaimed: () => claimed,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    claim() {
      if (claimed) return false;
      claimed = true;
      for (const listener of listeners) listener();
      return true;
    },
  };
}

export const homeEntranceClaim = createEntranceClaim();

function timelinePresentation(id: number) {
  return { id, ...createEntranceClaim() };
}

type Motion = {
  reduceMotion: boolean;
  presentation: ReturnType<typeof timelinePresentation>;
  beginTimelinePresentation: () => void;
};

const MotionContext = createContext<Motion | null>(null);

export function AppMotionProvider({ children }: { children: ReactNode }) {
  const initialReduceMotion = useReducedMotion();
  const [reduceMotion, setReduceMotion] = useState(initialReduceMotion);
  const [presentation, setPresentation] = useState(() => timelinePresentation(0));

  useEffect(() => {
    let needsInitialPreference = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      needsInitialPreference = false;
      setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (needsInitialPreference) setReduceMotion(enabled);
    }).catch(() => {});
    return () => {
      needsInitialPreference = false;
      subscription?.remove();
    };
  }, []);

  const value = useMemo(() => ({
    reduceMotion,
    presentation,
    beginTimelinePresentation: () => setPresentation((previous) => timelinePresentation(previous.id + 1)),
  }), [presentation, reduceMotion]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useAppMotion() {
  const motion = useContext(MotionContext);
  if (!motion) throw new Error('AppMotionProvider is missing.');
  return motion;
}
