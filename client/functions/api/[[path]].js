export async function onRequest({ request, env }) {
  const incoming = new URL(request.url);
  let backend;
  try {
    backend = new URL(env.API_ORIGIN);
    if (backend.protocol !== 'https:' || backend.username || backend.password || backend.pathname !== '/'
        || backend.search || backend.hash || backend.origin === incoming.origin) {
      throw new Error('Invalid API origin');
    }
  } catch {
    return Response.json({ code: 'GAME_SERVICES_UNAVAILABLE', error: 'Game services are not configured' }, { status: 503 });
  }

  const target = new URL(backend);
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const headers = new Headers(request.headers);
  for (const name of ['host', 'forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'cf-connecting-ip', 'cf-ipcountry', 'true-client-ip']) {
    headers.delete(name);
  }
  try {
    return await fetch(new Request(target, { method: request.method, headers, body: request.body, duplex: 'half', redirect: 'manual' }));
  } catch {
    return Response.json({ code: 'GAME_SERVICES_UNAVAILABLE', error: 'Game services are temporarily unavailable' }, { status: 502 });
  }
}
