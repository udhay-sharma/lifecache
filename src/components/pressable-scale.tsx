import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppMotion } from '@/app-motion';

type PressEvents = Pick<PressableProps, 'onPressIn' | 'onPressOut'>;

export function ScaleOnPress({ children, containerStyle }: {
  children: (events: PressEvents) => ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const { reduceMotion } = useAppMotion();
  const scale = useSharedValue(1);
  const transform = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const spring = { duration: 160, dampingRatio: 0.85, reduceMotion: ReduceMotion.Never };

  return (
    <Animated.View style={[containerStyle, !reduceMotion && transform]}>
      {children({
        onPressIn: () => { if (!reduceMotion) scale.set(withSpring(0.97, spring)); },
        onPressOut: () => scale.set(reduceMotion ? 1 : withSpring(1, spring)),
      })}
    </Animated.View>
  );
}

export function PressableScale({ containerStyle, onPressIn, onPressOut, ...props }: PressableProps & {
  containerStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <ScaleOnPress containerStyle={containerStyle}>
      {(events) => (
        <Pressable {...props}
          onPressIn={(event) => {
            events.onPressIn?.(event);
            onPressIn?.(event);
          }}
          onPressOut={(event) => {
            events.onPressOut?.(event);
            onPressOut?.(event);
          }}
        />
      )}
    </ScaleOnPress>
  );
}
