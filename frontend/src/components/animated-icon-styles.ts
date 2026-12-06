import { Dimensions, StyleSheet } from 'react-native';
import { Easing, Keyframe } from 'react-native-reanimated';
const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
export const keyframe = new Keyframe({
  0: { transform: [{ scale: INITIAL_SCALE_FACTOR }] },
  100: { transform: [{ scale: 1 }], easing: Easing.elastic(0.7) },
});
export const logoKeyframe = new Keyframe({
  0: { transform: [{ scale: 1.3 }], opacity: 0 },
  40: { transform: [{ scale: 1.3 }], opacity: 0, easing: Easing.elastic(0.7) },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.elastic(0.7) },
});
export const glowKeyframe = new Keyframe({
  0: { transform: [{ rotateZ: '0deg' }] },
  100: { transform: [{ rotateZ: '7200deg' }] },
});
export const nativeStyles = StyleSheet.create({
  imageContainer: { justifyContent: 'center', alignItems: 'center' },
  glow: { width: 201, height: 201, position: 'absolute' },
  iconContainer: { justifyContent: 'center', alignItems: 'center', width: 128, height: 128, zIndex: 100 },
  image: { width: 76, height: 71 },
  background: { borderRadius: 40, experimental_backgroundImage: `linear-gradient(180deg, #4945ff, #4945ff)`, width: 128, height: 128, position: 'absolute' },
  splashOverlay: { ...StyleSheet.absoluteFill, backgroundColor: '#4945ff', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
});
export const webStyles = StyleSheet.create({
  container: { alignItems: 'center', width: '100%', zIndex: 1000, position: 'absolute', top: 128 / 2 + 138 },
  imageContainer: { justifyContent: 'center', alignItems: 'center' },
  glow: { width: 201, height: 201, position: 'absolute' },
  iconContainer: { justifyContent: 'center', alignItems: 'center', width: 128, height: 128 },
  image: { position: 'absolute', width: 76, height: 71 },
  background: { width: 128, height: 128, position: 'absolute' },
});