import { z } from 'zod';

/**
 * Body the branch upload connector POSTs to the `powersync-upload` Edge Function:
 * exactly one PowerSync CRUD transaction (AGENTS.md rule 13).
 * The Edge Function and `apply_crud_transaction` arrive in Phase 1; this is the shared contract.
 */
export const uploadOpSchema = z.object({
  op: z.enum(['PUT', 'PATCH', 'DELETE']),
  table: z.string().min(1),
  id: z.uuid(),
  data: z.record(z.string(), z.unknown()).optional(),
});
export type UploadOp = z.infer<typeof uploadOpSchema>;

export const uploadTransactionSchema = z.object({
  /**
   * Local id of the transaction's first CRUD op. Op ids increase monotonically in the
   * device's upload queue and every transaction has a distinct first op, so the backend
   * keys idempotency on (device, first_op_id) in `applied_upload_transactions`.
   */
  first_op_id: z.int().nonnegative(),
  /** PowerSync's local transaction id; null for writes made outside a transaction. */
  transaction_id: z.int().nonnegative().nullable(),
  ops: z.array(uploadOpSchema).min(1),
});
export type UploadTransaction = z.infer<typeof uploadTransactionSchema>;
