import { UpdateType, type CrudEntry, type UploadMutationsOptions } from '@powersync/node';
import type { UploadOp, UploadTransaction } from '@bizna/contracts';
import type { DeviceCredentials } from './credentials.js';

export interface UploaderOptions {
  /** `${SUPABASE_URL}/functions/v1/powersync-upload` */
  uploadUrl: string;
  supabaseAnonKey: string;
  credentials: DeviceCredentials;
  fetch?: typeof fetch;
}

/** The Edge Function did not accept the transaction; PowerSync should retry later. */
export class UploadRetryableError extends Error {
  constructor(readonly status: number) {
    super(`powersync-upload responded ${status}; will retry`);
    this.name = 'UploadRetryableError';
  }
}

const OP_NAMES: Record<UpdateType, UploadOp['op']> = {
  [UpdateType.PUT]: 'PUT',
  [UpdateType.PATCH]: 'PATCH',
  [UpdateType.DELETE]: 'DELETE',
};

function toUploadOp(entry: CrudEntry): UploadOp {
  const op: UploadOp = { op: OP_NAMES[entry.op], table: entry.table, id: entry.id };
  if (entry.opData) op.data = entry.opData;
  return op;
}

/**
 * Upload connector (AGENTS.md rule 13): sends one CRUD transaction at a time to the
 * `powersync-upload` Edge Function. The function answers 2xx both when it applied the
 * transaction and when it rejected it permanently (stored in `sync_rejections`), so any
 * non-2xx is temporary: throw, and PowerSync retries with backoff.
 */
export function createUploader(options: UploaderOptions) {
  const doFetch = options.fetch ?? fetch;

  return async function uploadData({ database, abort }: UploadMutationsOptions): Promise<void> {
    const transaction = await database.getNextCrudTransaction();
    const firstOp = transaction?.crud[0];
    if (!transaction || !firstOp) return;

    const body: UploadTransaction = {
      first_op_id: firstOp.clientId,
      transaction_id: transaction.transactionId ?? null,
      ops: transaction.crud.map(toUploadOp),
    };
    const token = await options.credentials.getToken(abort);
    const response = await doFetch(options.uploadUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        apikey: options.supabaseAnonKey,
      },
      body: JSON.stringify(body),
      signal: abort ?? null,
    });

    if (response.status === 401) options.credentials.invalidate();
    if (!response.ok) throw new UploadRetryableError(response.status);

    await transaction.complete();
  };
}
