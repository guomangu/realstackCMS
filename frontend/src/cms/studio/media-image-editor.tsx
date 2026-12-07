import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { FocalSrcsetPreview } from '@/cms/renderer/focal-srcset-preview';
export function MediaImageEditor({ url, focalX = .5, focalY = .5 }: { url?: string; focalX?: number; focalY?: number }) {
  const [angle, setAngle] = useState(0);
  const [point, setPoint] = useState({ x: focalX * 100, y: focalY * 100 });
  return <View>
    <Pressable onPress={() => setAngle(angle + 90)}><ThemedText>Rotate · {angle % 360}°</ThemedText></Pressable>
    <Pressable onPress={() => setPoint({ x: 25 + Math.random() * 50, y: 25 + Math.random() * 50 })}><ThemedText>Crop · set focal point {Math.round(point.x)}%, {Math.round(point.y)}%</ThemedText></Pressable>
    {url ? <FocalSrcsetPreview url={url} focalX={point.x / 100} focalY={point.y / 100} /> : null}
  </View>;
}
