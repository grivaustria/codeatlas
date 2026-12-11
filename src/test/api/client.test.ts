import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiDownload, apiPaged, apiRequest, ApiError, storeTokens } from '@/api/client';
import { useAuthStore } from '@/stores/auth-store';

const envelope = (
  data: unknown,
  meta: Record<string, unknown> = {},
  error = { type: 'NONE', message: 'No error' }
) => {
  return JSON.stringify({
    data,
    error,
    meta: { timestamp: '2026-01-01T00:00:00Z', requestId: 'r1', ...meta },
  });
};

const respond = (status: number, body: string) => {
  return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
};

afterEach(() => useAuthStore.getState().setAccessToken(null));

describe('apiRequest', () => {
  it('unwraps the envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respond(200, envelope({ status: 'ok' })));
    const result = await apiRequest<{ status: string }>('/api/health');
    expect(result.data.status).toBe('ok');
    expect(result.meta.requestId).toBe('r1');
  });

  it('throws ApiError with the server type and message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respond(404, envelope(null, {}, { type: 'NOT_FOUND', message: 'Invoice was not found.' }))
    );
    await expect(apiRequest('/api/invoices/x')).rejects.toMatchObject({
      status: 404,
      type: 'NOT_FOUND',
      message: 'Invoice was not found.',
    });
  });

  it('refreshes the session once on a 401 and retries', async () => {
    storeTokens({
      accessToken: 'old',
      refreshToken: 'r',
      accessTokenExpiresAt: '',
      refreshTokenExpiresAt: '',
    });
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        respond(401, envelope(null, {}, { type: 'UNAUTHORIZED', message: 'Sign in.' }))
      )
      .mockResolvedValueOnce(
        respond(
          200,
          envelope({
            accessToken: 'new',
            refreshToken: 'r2',
            accessTokenExpiresAt: '',
            refreshTokenExpiresAt: '',
          })
        )
      )
      .mockResolvedValueOnce(respond(200, envelope({ userName: 'owner' })));

    const result = await apiRequest<{ userName: string }>('/api/auth/me', { auth: true });

    expect(result.data.userName).toBe('owner');
    expect(useAuthStore.getState().accessToken).toBe('new');
    const retried = fetchMock.mock.calls[2][1] as RequestInit;
    expect((retried.headers as Record<string, string>).Authorization).toBe('Bearer new');
  });

  it('reports a server outage as SYSTEM_ERROR when there is no envelope', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 502 }));
    const error = await apiRequest('/api/health').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, type: 'SYSTEM_ERROR' });
  });
});

describe('apiPaged', () => {
  it('maps items and paging meta', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respond(200, envelope([{ id: 1 }], { page: 2, pageSize: 1, totalCount: 3, totalPages: 3 }))
    );
    const page = await apiPaged<{ id: number }>('/api/items', {
      query: { page: 2, pageSize: 1, search: '' },
    });
    expect(page).toEqual({
      items: [{ id: 1 }],
      page: 2,
      pageSize: 1,
      totalCount: 3,
      totalPages: 3,
    });
  });
});

describe('apiDownload', () => {
  it('returns the body as a blob with the server file name and sends the token', async () => {
    useAuthStore.getState().setAccessToken('token');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('PK-zip-bytes', {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename=card-1.0.0.zip',
        },
      })
    );
    const file = await apiDownload('/api/assets/a1/versions/current/export', 'fallback.zip', {
      auth: true,
    });
    expect(file.fileName).toBe('card-1.0.0.zip');
    expect(await file.blob.text()).toBe('PK-zip-bytes');
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token');
  });

  it('falls back to the given name and throws ApiError from an error envelope', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('bytes', { status: 200 }))
      .mockResolvedValueOnce(
        respond(404, envelope(null, {}, { type: 'NOT_FOUND', message: 'Asset was not found.' }))
      );
    expect((await apiDownload('/api/x', 'fallback.zip')).fileName).toBe('fallback.zip');
    await expect(apiDownload('/api/x', 'fallback.zip')).rejects.toMatchObject({
      status: 404,
      type: 'NOT_FOUND',
    });
  });
});
