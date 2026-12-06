import { useRouter } from 'expo-router';

import { useSession } from '@/reconstruction/session';

export function useNewReconstruction() {
  const router = useRouter();
  const { dispatch } = useSession();

  return () => {
    dispatch({ type: 'start', mode: 'personal' });
    router.push('/new-reconstruction');
  };
}
