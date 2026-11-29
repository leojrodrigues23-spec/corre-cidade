# Louvor Hub

App mobile para equipes de louvor: ensaios, escala, repertório, cifras com transposição e chat em tempo real.

Feito com **Expo SDK 58 + React Native + TypeScript + Expo Router**, **TanStack Query**, **Zustand** e **Supabase**.
Interface 100% em português do Brasil, fonte Inter e ícones lucide.

> Status: **etapa 3 de 4** — telas prontas e conectadas ao Supabase (auth, banco com RLS, storage e realtime).
> Sem `.env`, o app roda com dados de exemplo. Notificações push e acabamentos finais vêm na etapa 4.

## Como rodar

Pré-requisitos: Node 20+ e o app **Expo Go** no celular (iOS ou Android).

```bash
cd louvor-hub
npm install
npx expo start
```

- **No celular:** abra o Expo Go e leia o QR code que aparece no terminal (o celular e o computador precisam estar na mesma rede Wi-Fi; se não estiverem, use `npx expo start --tunnel`).
- **No navegador:** pressione `w` no terminal (ou `npm run web`).

Sem configurar nada, o app usa os **dados de exemplo** do protótipo (IB Nova Vida, Marcos Silva como líder, setlist e escala do Culto de Domingo). As datas dos ensaios são geradas a partir de hoje, então sempre há ensaios futuros.

### Scripts

| Comando | O que faz |
| --- | --- |
| `npm start` | inicia o Expo |
| `npm test` | testes unitários (Jest): transposição, parser ChordPro, busca |
| `npm run typecheck` | checagem de tipos TypeScript |
| `npm run lint` | ESLint (`EXPO_OFFLINE=1 npm run lint` se estiver sem internet) |
| `npm run test:db` | aplica migrations + seed num Postgres local e roda 43 testes de RLS/regras |
| `npm run test:e2e` | testa o backend do app contra um Supabase local (`supabase start`) |
| `npm run seed:media` | envia os áudios/foto de exemplo do chat para o Storage |

## Variáveis de ambiente

Copie `.env.example` para `.env`:

```bash
cp .env.example .env
```

| Variável | Para quê |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | chave pública (anon) do projeto |
| `EXPO_PUBLIC_USE_MOCK` | `1` força os dados de exemplo |
| `EXPO_PUBLIC_EAS_PROJECT_ID` | ID do projeto EAS, usado pelas notificações push |

Nunca coloque a `service_role` key no app — só a chave `anon`.

## Conectar ao Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (região São Paulo, de preferência).
2. Aplique o banco com o [Supabase CLI](https://supabase.com/docs/guides/cli):
   ```bash
   npx supabase login
   npx supabase link --project-ref SEU_PROJECT_REF
   npx supabase db push            # cria tabelas, RLS, funções, buckets e realtime
   ```
   Sem CLI: cole os arquivos de `supabase/migrations/` (em ordem) no **SQL Editor** do painel.
3. (Opcional) Dados de exemplo iguais às telas: rode `supabase/seed.sql` no SQL Editor e depois
   ```bash
   SUPABASE_URL=https://SEU-PROJETO.supabase.co SUPABASE_SERVICE_ROLE_KEY=... npm run seed:media
   ```
   Login de teste: `marcos@louvorhub.test` / `louvor123` (líder). Outros: `andre@`, `ana@`, `camila@`, `lucas@`, `rafael@`, `debora@`, `thiago@louvorhub.test`.
4. No painel, em **Authentication → URL Configuration**, adicione às *Redirect URLs*:
   - `louvorhub://auth/callback` (app instalado / development build)
   - `exp://**` (Expo Go — o link mágico abre o app pelo endereço do Metro)
   - `http://localhost:8081/**` (versão web)
5. Preencha o `.env` com a URL e a chave **anon** (Project Settings → API) e reinicie o `npx expo start`.

O que fica onde:

| Recurso | Onde |
| --- | --- |
| Autenticação | e-mail/senha, link mágico (PKCE) e recuperação de senha |
| Permissões | **no banco**, com RLS em todas as tabelas + triggers (`supabase/migrations/…_rls.sql`, `…_functions.sql`) |
| Novo ministério / convite | RPCs `create_ministry`, `join_ministry`, `rotate_invite_code` |
| Fotos e áudios do chat | bucket privado `chat-media` (URLs assinadas); avatares no bucket público `avatars` |
| Tempo real | Realtime em `messages`, `message_reads` e `rehearsal_roles`; "online" e "digitando…" via Presence/Broadcast |

### Como as permissões foram testadas

- `npm run test:db`: 43 verificações em Postgres de verdade (membro não edita setlist, não responde pela escala de outro, não se promove; líder não cria admin; intruso não vê nada etc.).
- `npm run test:e2e`: o mesmo código do app (`src/api/supabaseBackend.ts`) contra Auth + PostgREST reais.
  Rode com `npx supabase start` e depois
  `E2E_SUPABASE_URL=http://127.0.0.1:54321 E2E_SUPABASE_ANON_KEY=<anon key local> npm run test:e2e`.
  Storage e Realtime não entram nesse teste automatizado.

## Estrutura

```
louvor-hub/
├── src/
│   ├── app/                    # rotas (Expo Router)
│   │   ├── (auth)/             # entrar (senha ou link mágico) e criar conta
│   │   ├── auth/callback.tsx   # retorno do link mágico
│   │   ├── boas-vindas.tsx     # criar ministério ou entrar com código
│   │   └── (app)/              # área logada
│   │       ├── (tabs)/         # Início, Agenda, Repertório, Chat, Perfil
│   │       ├── ensaio/[id]/    # detalhe (Músicas | Escala), chat, adicionar música
│   │       ├── ensaio/novo.tsx # criar ensaio (líder/admin)
│   │       ├── musica/[id]/    # cifra e editor ChordPro
│   │       ├── configuracoes/  # editar perfil, funções, igreja, convidar, permissões
│   │       └── notificacoes.tsx
│   ├── theme/theme.ts          # design tokens: cores (claro/escuro), espaços, raios, sombras, tipografia
│   ├── components/ui/          # Card, KeyBadge, StatusChip, Avatar, SectionHeader, FAB, ListRow,
│   │                           # SegmentedTabs, Sheet, Skeleton, EmptyState, Switch, TextField…
│   ├── components/{rehearsal,song,chat,navigation,brand}/
│   ├── api/                    # interface Backend: supabaseBackend (real) e mockBackend + hooks TanStack Query
│   ├── lib/chords/             # transpose(), parser ChordPro, notação Dó Ré Mi (+ testes)
│   ├── store/preferences.ts    # Zustand: tema, notação, tamanho da fonte da cifra, lembretes
│   ├── data/mock.ts            # dados de exemplo iguais aos das telas
│   └── types/models.ts
├── supabase/
│   ├── migrations/             # schema, funções/triggers, RLS, storage + realtime
│   ├── seed.sql                # dados de exemplo (IB Nova Vida…)
│   ├── seed-media/             # áudios e foto de exemplo do chat
│   └── tests/                  # testes de RLS (npm run test:db)
├── referencias/                # telas do protótipo (01 a 07)
└── assets/
```

## Cifras

As cifras ficam em **ChordPro**: o acorde vai entre colchetes logo antes da sílaba.

```
{start_of_verse: Verso 1}
[G]Tua graça [D/F#]me encon[Em]trou
{end_of_verse}
```

- O renderizador desenha cada acorde **exatamente sobre a sílaba** e só quebra a linha entre palavras.
- `transpose(acorde, semitons, tomDestino)` é uma função pura que trata baixo (D/F#), sustenido/bemol, menor, 7, maj7, sus, add, dim, aug e extensões. Escolhe ♯ ou ♭ conforme o tom de destino (F, Bb, Eb… usam bemol; G, D, A, E… usam sustenido).
- O tom transposto pode ser salvo **no ensaio** (`rehearsal_songs.key`) sem alterar a cifra original.
- "Abrir no Cifra Club" só abre a busca `https://www.cifraclub.com.br/?q=título artista` no navegador. O app não importa nem copia conteúdo de lá.

## Papéis

| Papel | Pode |
| --- | --- |
| Membro | confirmar/recusar presença, ver cifras, usar o chat |
| Líder | tudo do membro + criar ensaios, montar setlist e escala, editar cifras |
| Admin | tudo do líder + alterar permissões de outros líderes |

Um usuário pode participar de vários ministérios. Novos membros entram com o **código de convite** do ministério.

## Limitações conhecidas (Expo Go)

- **Push remoto** não funciona no Expo Go (Android) desde o SDK 53: para testar notificações push é preciso um *development build* (`npx expo run:android` / `eas build --profile development`). Lembretes locais funcionam no Expo Go.
- No modo mock, áudios de exemplo simulam a reprodução (não há arquivo). Áudios gravados no app tocam de verdade.
- O link mágico precisa ser aberto **no mesmo aparelho** em que foi pedido (fluxo PKCE).
