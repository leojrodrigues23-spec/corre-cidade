# Louvor Hub

App mobile para equipes de louvor: ensaios, escala, repertório, cifras com transposição e chat em tempo real.

Feito com **Expo SDK 58 + React Native + TypeScript + Expo Router**, **TanStack Query**, **Zustand** e **Supabase**.
Interface 100% em português do Brasil, fonte Inter e ícones lucide.

> Status: **etapa 2 de 4** — todas as telas prontas com dados de exemplo (mock).
> A conexão com o Supabase (etapa 3) e notificações/estados finais (etapa 4) vêm em seguida.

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

## Estrutura

```
louvor-hub/
├── src/
│   ├── app/                    # rotas (Expo Router)
│   │   ├── (tabs)/             # Início, Agenda, Repertório, Chat, Perfil
│   │   ├── ensaio/[id]/        # detalhe (Músicas | Escala), chat, adicionar música
│   │   ├── ensaio/novo.tsx     # criar ensaio (líder/admin)
│   │   ├── musica/[id]/        # cifra e editor ChordPro
│   │   ├── musica/nova.tsx
│   │   ├── configuracoes/      # editar perfil, funções, igreja, convidar, permissões
│   │   └── notificacoes.tsx
│   ├── theme/theme.ts          # design tokens: cores (claro/escuro), espaços, raios, sombras, tipografia
│   ├── components/ui/          # Card, KeyBadge, StatusChip, Avatar, SectionHeader, FAB, ListRow,
│   │                           # SegmentedTabs, Sheet, Skeleton, EmptyState, Switch, TextField…
│   ├── components/{rehearsal,song,chat,navigation,brand}/
│   ├── api/                    # interface Backend + hooks TanStack Query (mock hoje, Supabase na etapa 3)
│   ├── lib/chords/             # transpose(), parser ChordPro, notação Dó Ré Mi (+ testes)
│   ├── store/preferences.ts    # Zustand: tema, notação, tamanho da fonte da cifra, lembretes
│   ├── data/mock.ts            # dados de exemplo iguais aos das telas
│   └── types/models.ts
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
