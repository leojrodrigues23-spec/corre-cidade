import { normalizeKey } from '@/lib/chords/transpose';
import { normalizeSearch } from '@/lib/format';
import type { Song } from '@/types/models';

export type SongSort = 'az' | 'played' | 'recent';

/** Busca por título, artista ou tom (ex.: "G", "bb", "F#m"). */
export function filterSongs(songs: Song[], query: string, category: string | null, sort: SongSort = 'az'): Song[] {
  const q = normalizeSearch(query);
  const asKey = query.trim().length <= 3 ? normalizeKey(query) : null;
  const list = songs.filter((s) => {
    if (category && s.category !== category) return false;
    if (!q) return true;
    if (asKey && normalizeKey(s.key) === asKey) return true;
    // uma letra só ("G") busca apenas pelo tom
    if (asKey && q.length === 1) return false;
    return normalizeSearch(s.title).includes(q) || normalizeSearch(s.artist).includes(q);
  });
  const cmp: Record<SongSort, (a: Song, b: Song) => number> = {
    az: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
    played: (a, b) => b.timesPlayed - a.timesPlayed,
    recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  };
  return list.sort(cmp[sort]);
}
