# Domínio próprio (louvorhub.app)

O Expo só permite domínio próprio no plano pago. Por isso o `louvorhub.app` aponta para um
Cloudflare Worker (`louvor-hub-site`, conta do Cloudflare do ministério) que mostra o site
publicado em `https://louvor-hub.expo.app`. Toda publicação nova aparece no domínio na hora.

- `worker.js` — o código do Worker
- Domínios ligados ao Worker: `louvorhub.app` e `www.louvorhub.app` (redireciona para o principal)
