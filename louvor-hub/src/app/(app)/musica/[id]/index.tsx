import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowUpDown,
  ChevronLeft,
  EllipsisVertical,
  ExternalLink,
  Heart,
  Pencil,
  Settings2,
  Share2,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useMe, useSong, useUpdateSetlistItem } from "@/api";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { ChordSheetView } from "@/components/song/ChordSheetView";
import { SongInfoChip } from "@/components/song/SongInfoChip";
import { SongPracticeCard } from "@/components/song/SongPracticeCard";
import { TransposeSheet } from "@/components/song/TransposeSheet";
import { YouTubeCard } from "@/components/song/YouTubeCard";
import {
  Card,
  Chip,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Sheet,
  Skeleton,
  Text,
} from "@/components/ui";
import { parseChordPro, transposeSheet } from "@/lib/chords/chordpro";
import {
  applyDisplayMode,
  DISPLAY_MODE_SHORT,
  resolveDisplayMode,
  type SongDisplayMode,
} from "@/lib/chords/display";
import { formatKey } from "@/lib/chords/notation";
import { semitonesBetween } from "@/lib/chords/transpose";
import { cifraClubSearchUrl } from "@/lib/links";
import { canManage } from "@/lib/roles";
import { usePreferences } from "@/store/preferences";
import { useTheme } from "@/theme";
import { Alert } from "@/lib/alert";

export default function SongScreen() {
  const { id, rs, tom, ensaio } = useLocalSearchParams<{
    id: string;
    rs?: string;
    tom?: string;
    ensaio?: string;
  }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const song = useSong(id);
  const notation = usePreferences((s) => s.chordNotation);
  const fontScale = usePreferences((s) => s.chordFontScale);
  const setFontScale = usePreferences((s) => s.setChordFontScale);
  const byInstrument = usePreferences((s) => s.songDisplayByInstrument);
  const viewAs = usePreferences((s) => s.songViewAs);
  const showLabels = usePreferences((s) => s.showSectionLabels);
  const autoMode = resolveDisplayMode(me.instruments, byInstrument, viewAs);
  const [pickedMode, setPickedMode] = useState<SongDisplayMode | null>(null);
  const mode = pickedMode ?? autoMode;
  const updateItem = useUpdateSetlistItem(ensaio ?? "");

  const parsed = useMemo(
    () => (song.data ? parseChordPro(song.data.chordpro) : null),
    [song.data],
  );
  const sourceKey = parsed?.meta.key || song.data?.key || "C";
  const [targetKey, setTargetKey] = useState<string | null>(tom ?? null);
  const shownKey = targetKey ?? sourceKey;
  const sheet = useMemo(() => {
    if (!parsed) return null;
    const semis = semitonesBetween(sourceKey, shownKey);
    return applyDisplayMode(transposeSheet(parsed, semis, shownKey), mode);
  }, [parsed, sourceKey, shownKey, mode]);

  const [transposeOpen, setTransposeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const isLeader = canManage(me.role);
  const desktop = useIsDesktop();

  if (song.isError) {
    return (
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 60,
          backgroundColor: t.colors.background,
        }}
      >
        <ErrorState
          message="Não foi possível abrir esta cifra."
          onRetry={() => song.refetch()}
        />
      </View>
    );
  }

  const s = song.data;
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: t.spacing.screen,
          paddingBottom: 120 + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <IconButton
            icon={ChevronLeft}
            accessibilityLabel="Voltar"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/repertorio")
            }
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <IconButton
              icon={Heart}
              filled={favorite}
              iconColor={favorite ? t.colors.danger : undefined}
              accessibilityLabel={
                favorite ? "Remover dos favoritos" : "Favoritar"
              }
              onPress={() => setFavorite((f) => !f)}
            />
            <IconButton
              icon={EllipsisVertical}
              accessibilityLabel="Mais opções"
              onPress={() => setMenuOpen(true)}
            />
          </View>
        </View>

        {!s || !sheet ? (
          <View style={{ gap: 12 }}>
            <Skeleton width="70%" height={28} />
            <Skeleton width="40%" height={16} />
            <Skeleton height={56} radius={14} />
            <Skeleton height={64} radius={18} />
            <Skeleton height={360} radius={18} />
          </View>
        ) : (
          <View
            style={
              desktop
                ? { flexDirection: "row", gap: 28, alignItems: "flex-start" }
                : null
            }
          >
            <View style={desktop ? { width: 400 } : null}>
              <Text variant="h1">{s.title}</Text>
              <Text
                variant="body"
                color="textSecondary"
                style={{ marginBottom: 16 }}
              >
                {s.artist}
              </Text>

              <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
                <Pressable
                  onPress={() => setTransposeOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tom ${shownKey}. Toque para transpor`}
                >
                  <SongInfoChip
                    label="TOM"
                    value={formatKey(shownKey, notation)}
                    dark
                  />
                </Pressable>
                <SongInfoChip
                  label="CAPO"
                  value={s.capo ? `${s.capo}ª casa` : "—"}
                  flex={1.3}
                />
                <SongInfoChip
                  label="BPM"
                  value={s.bpm ? String(s.bpm) : "—"}
                  flex={1}
                />
                <SongInfoChip
                  label="ORIGINAL"
                  value={formatKey(s.originalKey, notation)}
                  flex={1.5}
                />
              </View>

              {s.youtubeUrl ? (
                <View style={{ marginBottom: 12 }}>
                  <YouTubeCard url={s.youtubeUrl} durationSec={s.durationSec} />
                </View>
              ) : null}

              <View style={{ marginBottom: 12 }}>
                <SongPracticeCard
                  key={`${s.id}:${s.bpm}`}
                  song={s}
                  canEdit={isLeader}
                />
              </View>
            </View>

            <View style={desktop ? { flex: 1, minWidth: 0 } : null}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                {(["full", "lyrics", "chords"] as const).map((m) => (
                  <Chip
                    key={m}
                    label={DISPLAY_MODE_SHORT[m]}
                    selected={mode === m}
                    onPress={() => setPickedMode(m === autoMode ? null : m)}
                  />
                ))}
                <View style={{ flex: 1 }} />
                <IconButton
                  icon={Settings2}
                  size={36}
                  accessibilityLabel="Como as músicas aparecem"
                  onPress={() => router.push("/configuracoes/exibicao")}
                />
              </View>

              <Card style={{ paddingTop: 14 }}>
                <View
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 12,
                    flexDirection: "row",
                    gap: 6,
                    zIndex: 2,
                  }}
                >
                  <FontButton
                    label="A−"
                    onPress={() => setFontScale(fontScale - 0.1)}
                    a11y="Diminuir fonte"
                  />
                  <FontButton
                    label="A+"
                    onPress={() => setFontScale(fontScale + 0.1)}
                    a11y="Aumentar fonte"
                  />
                </View>
                <View style={{ marginTop: 4 }}>
                  <ChordSheetView
                    sheet={sheet}
                    fontScale={mode === "lyrics" ? fontScale * 1.12 : fontScale}
                    notation={notation}
                    showLabels={showLabels}
                  />
                </View>
              </Card>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Barra inferior */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          flexDirection: "row",
          gap: 8,
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: insets.bottom + 10,
          backgroundColor: t.colors.surface,
          borderTopWidth: 1,
          borderTopColor: t.colors.divider,
        }}
      >
        <BarButton
          label="Transpor Tom"
          icon={ArrowUpDown}
          variant="primary"
          onPress={() => setTransposeOpen(true)}
        />
        {isLeader ? (
          <BarButton
            label="Editar Cifra"
            icon={Pencil}
            variant="muted"
            onPress={() => router.push(`/musica/${id}/editar`)}
          />
        ) : null}
        <BarButton
          label={s?.chartUrl ? "Abrir cifra" : "Abrir no Cifra Club"}
          icon={ExternalLink}
          variant="orange"
          onPress={() =>
            s &&
            Linking.openURL(
              s.chartUrl || cifraClubSearchUrl(s.title, s.artist),
            ).catch(() => Alert.alert("Não foi possível abrir o navegador."))
          }
        />
      </View>

      <TransposeSheet
        visible={transposeOpen}
        onClose={() => setTransposeOpen(false)}
        sourceKey={sourceKey}
        value={shownKey}
        onChange={setTargetKey}
        notation={notation}
        saving={updateItem.isPending}
        onSaveToRehearsal={
          rs && ensaio && isLeader
            ? () =>
                updateItem.mutate(
                  { id: rs, patch: { key: shownKey } },
                  {
                    onSuccess: () => {
                      setTransposeOpen(false);
                      Alert.alert(
                        "Tom salvo",
                        `Neste ensaio, "${s?.title}" será tocada em ${formatKey(shownKey, notation)}.`,
                      );
                    },
                    onError: () =>
                      Alert.alert(
                        "Não foi possível salvar o tom",
                        "Tente novamente.",
                      ),
                  },
                )
            : undefined
        }
      />

      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
        <ListGroup>
          <ListRow
            icon={Share2}
            title="Compartilhar cifra"
            onPress={() => {
              setMenuOpen(false);
              if (s)
                Share.share({
                  message: `${s.title} — ${s.artist} (tom ${shownKey})`,
                });
            }}
          />
          {isLeader ? (
            <ListRow
              icon={Pencil}
              accent="blue"
              title="Editar cifra"
              onPress={() => {
                setMenuOpen(false);
                router.push(`/musica/${id}/editar`);
              }}
            />
          ) : null}
        </ListGroup>
      </Sheet>
    </View>
  );
}

function FontButton({
  label,
  onPress,
  a11y,
}: {
  label: string;
  onPress: () => void;
  a11y: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36,
        height: 34,
        borderRadius: 10,
        backgroundColor: t.colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text variant="bodySemibold" weight="bold" style={{ fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}

function BarButton({
  label,
  icon: Icon,
  variant,
  onPress,
}: {
  label: string;
  icon: typeof Pencil;
  variant: "primary" | "muted" | "orange";
  onPress: () => void;
}) {
  const t = useTheme();
  const colors = {
    primary: { bg: t.colors.primary, fg: "#FFFFFF" },
    muted: { bg: t.colors.surfaceMuted, fg: t.colors.text },
    orange: { bg: t.colors.cifraClubSoft, fg: t.colors.cifraClub },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flex: variant === "primary" ? 1.25 : 1,
        minHeight: 54,
        borderRadius: t.radii.md,
        backgroundColor: colors.bg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        paddingHorizontal: 6,
        opacity: pressed ? 0.85 : 1,
        ...(variant === "primary" ? t.shadows.fab : null),
      })}
    >
      <Icon size={16} color={colors.fg} strokeWidth={2.1} />
      <Text
        variant="button"
        style={{ fontSize: 13, lineHeight: 16, flexShrink: 1 }}
        color={colors.fg}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
}
