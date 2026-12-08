-- Link da cifra (ex.: página da música no Cifra Club). Só o endereço: o app
-- abre a página no navegador, sem copiar o conteúdo.
alter table public.songs
  add column chart_url text check (chart_url is null or (chart_url ~* '^https?://' and length(chart_url) <= 500));
