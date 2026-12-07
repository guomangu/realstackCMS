import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function MediaImageEditor() { const [angle, setAngle] = useState(0), [point, setPoint] = useState({ x: 50, y: 50 }); return <View><Pressable onPress={() => setAngle(angle + 90)}><ThemedText>Rotate · {angle % 360}°</ThemedText></Pressable><Pressable onPress={() => setPoint({ x: 25 + Math.random() * 50, y: 25 + Math.random() * 50 })}><ThemedText>Crop · set focal point {Math.round(point.x)}%, {Math.round(point.y)}%</ThemedText></Pressable></View>; }
