import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const pathLength = 760;
const durationScale = 2;
const ms = (value) => value * durationScale;

export default function LaunchAnimation() {
  const [isVisible, setIsVisible] = useState(true);
  const draw = useSharedValue(0);
  const fill = useSharedValue(0);
  const accent = useSharedValue(0);
  const word = useSharedValue(0);
  const tagline = useSharedValue(0);
  const breathe = useSharedValue(1);
  const overlay = useSharedValue(1);

  useEffect(() => {
    draw.value = withTiming(1, { duration: ms(500), easing: Easing.out(Easing.cubic) });
    fill.value = withDelay(ms(500), withTiming(1, { duration: ms(200), easing: Easing.out(Easing.cubic) }));
    accent.value = withDelay(ms(700), withTiming(1, { duration: ms(150), easing: Easing.out(Easing.cubic) }));
    word.value = withDelay(ms(850), withTiming(1, { duration: ms(250), easing: Easing.out(Easing.cubic) }));
    tagline.value = withDelay(ms(1050), withTiming(1, { duration: ms(200), easing: Easing.out(Easing.cubic) }));
    breathe.value = withDelay(ms(700), withSequence(
      withTiming(1.02, { duration: ms(600), easing: Easing.inOut(Easing.cubic) }),
      withTiming(1, { duration: ms(600), easing: Easing.inOut(Easing.cubic) })
    ));
    overlay.value = withDelay(ms(1450), withTiming(0, { duration: ms(250), easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(setIsVisible)(false);
    }));
  }, [accent, breathe, draw, fill, overlay, tagline, word]);

  const shellStyle = useAnimatedStyle(() => ({
    opacity: overlay.value,
    transform: [{ scale: breathe.value }],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: interpolate(word.value, [0, 1], [10, 0]) }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({ opacity: tagline.value }));

  const hatProps = useAnimatedProps(() => ({
    strokeDashoffset: pathLength * (1 - draw.value),
    fillOpacity: fill.value,
  }));

  const accentProps = useAnimatedProps(() => ({
    width: 108 * accent.value,
    opacity: accent.value,
  }));

  if (!isVisible) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, shellStyle]}>
      <Svg width={220} height={168} viewBox="0 0 340 220">
        <AnimatedPath
          d="M72 150 C47 136 42 102 62 82 C77 67 98 67 111 82 C119 48 148 28 170 28 C202 28 229 49 239 82 C252 67 275 67 290 82 C310 102 305 136 280 150 C268 157 251 159 238 158 L238 186 L102 186 L102 158 C88 159 78 155 72 150 Z"
          stroke="#FFFFFF"
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={pathLength}
          animatedProps={hatProps}
          fill="#FFFFFF"
        />
        <AnimatedRect x={116} y={198} height={8} rx={4} fill="#22C55E" animatedProps={accentProps} />
      </Svg>
      <Animated.Text style={[styles.logo, wordStyle]}>LETSEMA</Animated.Text>
      <Animated.Text style={[styles.tagline, taglineStyle]}>Delivered To You</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 999,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    marginTop: 18,
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 0,
  },
  tagline: {
    marginTop: 8,
    color: '#22C55E',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0,
  },
});
