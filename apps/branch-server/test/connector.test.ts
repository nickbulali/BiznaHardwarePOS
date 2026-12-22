import { describe, expect, it, vi } from 'vitest';
import { UpdateType, type CrudEntry, type UploadMutationsOptions } from '@powersync/node';
import { uploadTransactionSchema } from '@bizna/contracts';
import { createUploader, UploadRetryableError } from '../src/sync/connector.js';
import type { DeviceCredentials } from '../src/sync/credentials.js';

const PRODUCT_ID = '0193f2a0-0000-7000-8000-000000000001';

function entry(clientId: number, op: UpdateType, opData?: Record<string, unknown>): CrudEntry {
  return {
    clientId,
    id: PRODUCT_ID,
    op,
    table: 'products',
    transactionId: 7,
    ...(opData ? { opData } : {}),
    toJSON: () => ({}),
    equals: () => false,
    toComparisonArray: () => [],
  };
}

function setup(status: number) {
  const complete = vi.fn(async () => undefined);
  const transaction = {
    crud: [entry(41, UpdateType.PUT, { name: 'Cement 50kg' }), entry(42, UpdateType.DELETE)],
    transactionId: 7,
    complete,
  };
  const database = { getNextCrudTransaction: vi.fn(async () => transaction) };
  const fetchMock = vi.fn(async () => new Response(null, { status }));
  const credentials: DeviceCredentials = {
    getToken: vi.fn(async () => 'device-jwt'),
    invalidate: vi.fn(),
  };
  const upload = createUploader({
    uploadUrl: 'http://supabase.test/functions/v1/powersync-upload',
    supabaseAnonKey: 'anon',
    credentials,
    fetch: fetchMock,
  });
  const options = { database } as unknown as UploadMutationsOptions;
  return { upload, options, complete, fetchMock, credentials };
}

describe('createUploader', () => {
  it('posts one transaction matching the upload contract, then completes it', async () => {
    const { upload, options, complete, fetchMock } = setup(200);
    await upload(options);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://supabase.test/functions/v1/powersync-upload');
    expect(init.headers).toMatchObject({ authorization: 'Bearer device-jwt', apikey: 'anon' });
    expect(uploadTransactionSchema.parse(JSON.parse(String(init.body)))).toEqual({
      first_op_id: 41,
      transaction_id: 7,
      ops: [
        { op: 'PUT', table: 'products', id: PRODUCT_ID, data: { name: 'Cement 50kg' } },
        { op: 'DELETE', table: 'products', id: PRODUCT_ID },
      ],
    });
    expect(complete).toHaveBeenCalledOnce();
  });

  it('throws on a 5xx so PowerSync retries, without completing', async () => {
    const { upload, options, complete } = setup(503);
    await expect(upload(options)).rejects.toBeInstanceOf(UploadRetryableError);
    expect(complete).not.toHaveBeenCalled();
  });

  it('invalidates credentials on 401 and retries later', async () => {
    const { upload, options, complete, credentials } = setup(401);
    await expect(upload(options)).rejects.toBeInstanceOf(UploadRetryableError);
    expect(credentials.invalidate).toHaveBeenCalledOnce();
    expect(complete).not.toHaveBeenCalled();
  });

  it('does nothing when the queue is empty', async () => {
    const fetchMock = vi.fn();
    const upload = createUploader({
      uploadUrl: 'http://supabase.test/functions/v1/powersync-upload',
      supabaseAnonKey: 'anon',
      credentials: { getToken: async () => 'jwt', invalidate: () => undefined },
      fetch: fetchMock,
    });
    const database = { getNextCrudTransaction: async () => null };
    await upload({ database } as unknown as UploadMutationsOptions);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
