/**
 * Louvor Hub — domínio próprio (louvorhub.app).
 * Mostra o site publicado no EAS Hosting (louvor-hub.expo.app) neste endereço.
 * Assim cada atualização publicada aparece aqui na hora, sem outro deploy.
 */
const ORIGIN = 'https://louvor-hub.expo.app';
const MAIN_HOST = 'louvorhub.app';

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // www.louvorhub.app → louvorhub.app
    if (url.hostname !== MAIN_HOST) {
      url.hostname = MAIN_HOST;
      return Response.redirect(url.toString(), 301);
    }

    const target = new URL(url.pathname + url.search, ORIGIN);
    const headers = new Headers(request.headers);
    headers.delete('host');
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      redirect: 'manual',
    });

    const out = new Headers(upstream.headers);
    // redirecionamentos do site original continuam no domínio próprio
    const loc = out.get('location');
    if (loc && loc.startsWith(ORIGIN)) out.set('location', `https://${MAIN_HOST}${loc.slice(ORIGIN.length)}`);
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
  },
};
