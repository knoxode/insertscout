import { db } from "@/lib/db";
import { workers } from "@/db/schema";

export async function registerWorker(
  worker_group_id: string,
  instance_id: string,
  name: string,
  queues: string,
  total_slots: number,
  active_slots: number,
  metadata: Record<string, unknown>,
) {

  const now = new Date();
  const worker: typeof workers.$inferInsert = {
    worker_group_id: worker_group_id,
    instance_id: instance_id,
    name: name,
    queues: queues,
    total_slots: total_slots,
    active_slots: active_slots,
    is_draining: false,
    is_active: true,
    metadata: metadata,
    last_heartbeat: now,
  }
  await db.insert(workers)
    .values(worker)
    .onConflictDoUpdate({
      target: workers.worker_group_id,
      set: {
        instance_id,
        name,
        queues,
        total_slots,
        is_active: true,
        is_draining: false,
        metadata,
        last_heartbeat: now,
        updated_at: now,
      }
    });
}
