import { useMemo, useRef } from 'react';
import { Animated, Image, PanResponder, StyleSheet, View } from 'react-native';
import { pinchScale, touchDistance } from '../utils/gestures';

interface Props {
  uri: string;
}

/** Full-screen pinch-to-zoom image used by the product gallery (NEX-176). */
export function ZoomableImage({ uri }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const baseScale = useRef(1);
  const startDistance = useRef(0);
  const current = useRef(1);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length === 2,
        onMoveShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length === 2,
        onPanResponderGrant: (evt) => {
          startDistance.current = touchDistance(evt.nativeEvent.touches);
          baseScale.current = current.current;
        },
        onPanResponderMove: (evt) => {
          const next = pinchScale(
            baseScale.current,
            startDistance.current,
            touchDistance(evt.nativeEvent.touches),
          );
          current.current = next;
          scale.setValue(next);
        },
        onPanResponderRelease: () => {
          if (current.current < 1.05) {
            current.current = 1;
            Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
          }
        },
      }),
    [scale],
  );

  return (
    <View style={styles.container} {...responder.panHandlers}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Image source={{ uri }} style={styles.image} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 1 },
});
