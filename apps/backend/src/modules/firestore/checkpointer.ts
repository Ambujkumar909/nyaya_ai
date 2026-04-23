/**
 * Firestore-backed LangGraph checkpointer.
 *
 * Persists graph state after every node transition so that human_confirm interrupts
 * can resume across sessions and restarts.
 */
import { BaseCheckpointSaver, type Checkpoint, type CheckpointMetadata, type CheckpointTuple, type RunnableConfig } from "@langchain/langgraph";
import { firestore } from "./admin.js";

export class FirestoreCheckpointer extends BaseCheckpointSaver {
  constructor(private readonly collectionPath = "graph_checkpoints") {
    super();
  }

  async getTuple(config: RunnableConfig): Promise<CheckpointTuple | undefined> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) return undefined;
    const snap = await firestore.collection(this.collectionPath).doc(threadId).get();
    if (!snap.exists) return undefined;
    const data = snap.data() as { checkpoint: Checkpoint; metadata: CheckpointMetadata };
    return {
      config,
      checkpoint: data.checkpoint,
      metadata: data.metadata,
    };
  }

  async *list(config: RunnableConfig): AsyncGenerator<CheckpointTuple> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) return;
    const tuple = await this.getTuple(config);
    if (tuple) yield tuple;
  }

  async put(
    config: RunnableConfig,
    checkpoint: Checkpoint,
    metadata: CheckpointMetadata,
  ): Promise<RunnableConfig> {
    const threadId = config.configurable?.thread_id;
    if (!threadId) throw new Error("thread_id required on RunnableConfig");
    await firestore.collection(this.collectionPath).doc(threadId).set(
      { checkpoint, metadata, updatedAt: new Date().toISOString() },
      { merge: true },
    );
    return config;
  }

  async putWrites(): Promise<void> {
    // No-op — `put` already persists full state per step.
  }
}
