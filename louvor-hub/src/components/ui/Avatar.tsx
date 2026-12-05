import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';

import { initials } from '@/lib/format';
import type { Profile } from '@/types/models';
import { avatarGradients, useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  profile?: (Pick<Profile, 'fullName' | 'avatarUrl' | 'color'> & { displayName?: string }) | null;
  size?: number;
  /** Borda (usada no AvatarStack e sobre fundos escuros). */
  ring?: string;
};

/** Avatar circular: foto ou iniciais sobre gradiente. Sem perfil → "vago" tracejado. */
export function Avatar({ profile, size = 40, ring }: Props) {
  const t = useTheme();
  const ringStyle = ring ? { borderWidth: 2, borderColor: ring } : null;

  if (!profile) {
    return (
      <View
        accessibilityLabel="Vaga aberta"
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: t.colors.textMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Plus size={size * 0.42} color={t.colors.textMuted} strokeWidth={1.8} />
      </View>
    );
  }

  if (profile.avatarUrl) {
    return (
      <Image
        source={{ uri: profile.avatarUrl }}
        style={[{ width: size, height: size, borderRadius: size / 2 }, ringStyle]}
        accessibilityLabel={profile.fullName}
      />
    );
  }

  const colors = avatarGradients[profile.color] ?? avatarGradients.purple;
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }, ringStyle]} accessibilityLabel={profile.fullName}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: t.fonts.bold, fontSize: size * 0.36, lineHeight: size * 0.44 }} color="#FFFFFF">
          {initials(profile.displayName ?? profile.fullName)}
        </Text>
      </LinearGradient>
    </View>
  );
}

/** Avatares sobrepostos. */
export function AvatarStack({ profiles, size = 28, max = 4, ring }: { profiles: Profile[]; size?: number; max?: number; ring: string }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {profiles.slice(0, max).map((p, i) => (
        <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.3, zIndex: max - i }}>
          <Avatar profile={p} size={size} ring={ring} />
        </View>
      ))}
    </View>
  );
}
