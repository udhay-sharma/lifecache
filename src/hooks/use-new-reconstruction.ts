import { useRouter } from 'expo-router';

import { useAppMotion } from '@/app-motion';
import { useSession } from '@/reconstruction/session';

export function useNewReconstruction() {
  const router = useRouter();
  const { beginTimelinePresentation } = useAppMotion();
  const { dispatch } = useSession();

  return () => {
    beginTimelinePresentation();
    dispatch({ type: 'start', mode: 'personal' });
    router.push('/new-reconstruction');
  };
}
