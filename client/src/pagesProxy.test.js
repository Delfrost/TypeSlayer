import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../functions/api/[[path]].js';
import { accountError } from './components/Auth/accountError.js';

afterEach(() => vi.unstubAllGlobals());

describe('Pages API proxy', () => {
  it('forwards the original path, request body and session cookies', async () => {
    const upstream = vi.fn(async () => new Response('{"success":true}', {
      headers: { 'set-cookie': 'typeslayer_session=example; Path=/api; HttpOnly; Secure; SameSite=Lax' }
    }));
    vi.stubGlobal('fetch', upstream);
    const request = new Request('https://game.example/api/games/session?retry=1', {
      method: 'POST', headers: { cookie: 'typeslayer_session=old', 'content-type': 'application/json', 'x-forwarded-for': 'spoofed' }, body: '{"score":1}'
    });
    const response = await onRequest({ request, env: { API_ORIGIN: 'https://backend.example' } });
    const forwarded = upstream.mock.calls[0][0];
    expect(forwarded.url).toBe('https://backend.example/api/games/session?retry=1');
    expect(forwarded.headers.get('cookie')).toBe('typeslayer_session=old');
    expect(forwarded.headers.has('x-forwarded-for')).toBe(false);
    expect(await forwarded.text()).toBe('{"score":1}');
    expect(response.headers.get('set-cookie')).toContain('typeslayer_session=example');
  });

  it('rejects missing and invalid origins and reports upstream failures', async () => {
    const request = new Request('https://game.example/api/health');
    for (const origin of [undefined, 'http://backend.example', 'https://backend.example/path', 'https://user:secret@backend.example', 'https://game.example']) {
      const response = await onRequest({ request, env: { API_ORIGIN: origin } });
      expect(response.status).toBe(503);
      expect(accountError({ response: { data: await response.json() } }, 'Try again.'))
        .toBe('Account services are currently unavailable. You can still play as a guest.');
    }
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const response = await onRequest({ request, env: { API_ORIGIN: 'https://backend.example' } });
    expect(response.status).toBe(502);
    expect((await response.json()).code).toBe('GAME_SERVICES_UNAVAILABLE');
  });
});
