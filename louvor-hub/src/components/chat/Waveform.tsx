import { View } from 'react-native';

type Props = { data: number[]; progress: number; playedColor: string; restColor: string; height?: number; barWidth?: number; gap?: number };

/** Barras de amplitude (0–1). A parte já tocada usa `playedColor`. */
export function Waveform({ data, progress, playedColor, restColor, height = 26, barWidth = 3, gap = 2.5 }: Props) {
  const cut = Math.round(data.length * Math.min(1, Math.max(0, progress)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height, gap }} aria-hidden>
      {data.map((v, i) => (
        <View
          key={i}
          style={{
            width: barWidth,
            height: Math.max(4, v * height),
            borderRadius: barWidth,
            backgroundColor: i < cut ? playedColor : restColor,
          }}
        />
      ))}
    </View>
  );
}

/** Reduz/expande uma lista de níveis para `bars` barras. */
export function resampleWaveform(levels: number[], bars = 32): number[] {
  if (levels.length === 0) return Array(bars).fill(0.3);
  return Array.from({ length: bars }, (_, i) => {
    const from = Math.floor((i * levels.length) / bars);
    const to = Math.max(from + 1, Math.floor(((i + 1) * levels.length) / bars));
    const slice = levels.slice(from, to);
    return Math.round((slice.reduce((a, b) => a + b, 0) / slice.length) * 100) / 100;
  });
}

/** Converte metering em dBFS (-160…0) para 0–1. */
export const dbToLevel = (db?: number) => (db === undefined ? 0.3 : Math.min(1, Math.max(0.08, (db + 55) / 55)));
