import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Animated as NativeAnimated, Easing, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppMotion } from '@/app-motion';

type PressEvents = Pick<PressableProps, 'onPressIn' | 'onPressOut'>;

type ScaleOnPressProps = {
  children: (events: PressEvents) => ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
};

export function ScaleOnPress({ children, containerStyle }: ScaleOnPressProps) {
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

function NativeScaleOnPress({ children, containerStyle }: ScaleOnPressProps) {
  const { reduceMotion } = useAppMotion();
  const [scale] = useState(() => new NativeAnimated.Value(1));

  useLayoutEffect(() => {
    if (reduceMotion) scale.setValue(1);
    return () => scale.stopAnimation();
  }, [reduceMotion, scale]);

  return (
    <NativeAnimated.View style={[containerStyle, !reduceMotion && { transform: [{ scale }] }]}>
      {children({
        onPressIn: () => {
          if (reduceMotion) return;
          NativeAnimated.timing(scale, {
            toValue: 0.98, duration: 90, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false,
          }).start();
        },
        onPressOut: () => {
          if (reduceMotion) return;
          NativeAnimated.spring(scale, {
            toValue: 1, stiffness: 520, damping: 28, mass: 0.45, overshootClamping: true,
            restDisplacementThreshold: 0.001, restSpeedThreshold: 0.05,
            useNativeDriver: true, isInteraction: false,
          }).start();
        },
      })}
    </NativeAnimated.View>
  );
}

export function PressableScale({ containerStyle, nativeFeedback, onPressIn, onPressOut, ...props }: PressableProps & {
  containerStyle?: StyleProp<ViewStyle>;
  nativeFeedback?: boolean;
}) {
  const Feedback = nativeFeedback ? NativeScaleOnPress : ScaleOnPress;
  return (
    <Feedback containerStyle={containerStyle}>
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
    </Feedback>
  );
}
