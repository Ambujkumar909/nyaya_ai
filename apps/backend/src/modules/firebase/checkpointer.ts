/**
 * LangGraph checkpointer backed by Firestore. Keeps audit state across
 * human-confirm interrupts so the pipeline can resume mid-flight.
 */
import {
  BaseCheckpointSaver,
  type Checkpoint,
  type CheckpointMetadata,
  type CheckpointTuple,
  type PendingWrite,
} from "@langchain/langgraph-checkpoint";
import type { RunnableConfig } from "@langchain/core/runnables";
import { firestore } from "./admin.js";

const COLL = "_langgraph_checkpoints";

export class FirestoreCheckpointer extends BaseCheckpointSaver {
  async getTuple(cfg: RunnableConfig): Promise<CheckpointTuple | undefined> {
    const threadId = cfg.configurable?.thread_id;
    if (!threadId) return undefined;
    const snap = await firestore.collection(COLL).doc(String(threadId)).get();
    if (!snap.exists) return undefined;
    const data = snap.data() as {
      checkpoint: Checkpoint;
      metadata: CheckpointMetadata;
      parentConfig?: RunnableConfig;
    };
    return {
      config: cfg,
      checkpoint: data.checkpoint,
      metadata: data.metadata,
      parentConfig: data.parentConfig,
    };
  }

  async *list(): AsyncGenerator<CheckpointTuple> {
    // Not used by the current graph; implement if/when needed.
    return;
  }

  async put(
    cfg: RunnableConfig,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata,
  ): Promise<RunnableConfig> {
    const threadId = cfg.configurable?.thread_id;
    if (!threadId) return cfg;
    await firestore.collection(COLL).doc(String(threadId)).set(
      {
        checkpoint,
        metadata,
        parentConfig: cfg,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return cfg;
  }

  async putWrites(
    cfg: RunnableConfig,
    writes: PendingWrite[],
    taskId: string,
  ): Promise<void> {
    const threadId = cfg.configurable?.thread_id;
    if (!threadId) return;
    await firestore
      .collection(COLL)
      .doc(String(threadId))
      .collection("writes")
      .doc(taskId)
      .set({ writes, updatedAt: new Date().toISOString() });
  }
}
