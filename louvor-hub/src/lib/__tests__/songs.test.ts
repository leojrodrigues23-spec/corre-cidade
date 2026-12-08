import { songs } from '@/data/mock';

import { filterSongs } from '../songs';

describe('filterSongs', () => {
  it('busca por título sem acento', () => {
    expect(filterSongs(songs, 'graca', null).map((s) => s.id)).toEqual(['s-graca']);
  });
  it('busca por artista', () => {
    expect(filterSongs(songs, 'gabriela', null).map((s) => s.title)).toEqual(['Lugar Secreto', 'Me Atraiu']);
  });
  it('busca por tom', () => {
    const g = filterSongs(songs, 'G', null).map((s) => s.title);
    expect(g).toContain('Ousado Amor');
    expect(g).toContain('Graça que Alcança');
    expect(g).not.toContain('Lugar Secreto');
    expect(filterSongs(songs, 'bb', null)).toEqual([]);
  });
  it('filtra por categoria e ordena por mais tocadas', () => {
    const list = filterSongs(songs, '', 'Adoração', 'played');
    expect(list.every((s) => s.category === 'Adoração')).toBe(true);
    expect(list[0].title).toBe('Bondade de Deus');
  });
});
