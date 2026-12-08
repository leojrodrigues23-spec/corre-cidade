-- =============================================================================
-- Louvor Hub — mapa de batidas do áudio de referência
--   beat_map = { beats: [segundos…], downbeat: índice do 1º tempo, bpm: andamento médio }
--   Detectado automaticamente (no navegador do líder) quando o áudio é enviado.
--   O metrônomo "com o áudio" bate nessas batidas, acompanhando a gravação de verdade.
-- =============================================================================
alter table public.songs
  add column beat_map jsonb,
  add constraint songs_beat_map_shape check (
    beat_map is null or (
      jsonb_typeof(beat_map -> 'beats') = 'array'
      and jsonb_array_length(beat_map -> 'beats') <= 5000
      and jsonb_typeof(beat_map -> 'downbeat') = 'number'
      and pg_column_size(beat_map) <= 120000
    )
  );

-- Trocar o áudio invalida o mapa antigo
create or replace function public.songs_clear_beat_map()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.audio_path is distinct from old.audio_path and new.beat_map is not distinct from old.beat_map then
    new.beat_map := null;
  end if;
  return new;
end;
$$;
create trigger songs_clear_beat_map before update of audio_path on public.songs
  for each row execute function public.songs_clear_beat_map();
revoke execute on function public.songs_clear_beat_map() from public, anon, authenticated;
