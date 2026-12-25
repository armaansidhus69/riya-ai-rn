import { getApiUrl } from "../config";
import type { Conversation, MemoryFact, Task } from "../types";
import { authedFetch, getAccessToken } from "./auth";
import { createRequestId, logger } from "./logger";
import { mergeByUpdatedAt } from "./syncHelpers";

export interface CloudSyncResult {
  tasks?: Task[];
  memories?: MemoryFact[];
  conversations?: Conversation[];
}

export async function syncFromCloud(
  localTasks: Task[],
  localMemories: MemoryFact[],
  localConversations: Conversation[]
): Promise<CloudSyncResult> {
  const token = await getAccessToken();
  if (!token) return {};

  const requestId = createRequestId();
  const startedAt = Date.now();
  const result: CloudSyncResult = {};

  try {
    const [tasksRes, memRes, convRes] = await Promise.allSettled([
      authedFetch(getApiUrl("/api/tasks"), { method: "GET" }, false, requestId),
      authedFetch(getApiUrl("/api/memories"), { method: "GET" }, false, requestId),
      authedFetch(getApiUrl("/api/conversations"), { method: "GET" }, false, requestId),
    ]);

    if (tasksRes.status === "fulfilled" && Array.isArray(tasksRes.value?.tasks || tasksRes.value)) {
      const remoteTasks: Task[] = tasksRes.value?.tasks || tasksRes.value;
      result.tasks = mergeByUpdatedAt(localTasks, remoteTasks);
    }
    if (memRes.status === "fulfilled" && Array.isArray(memRes.value?.memories || memRes.value)) {
      const remoteMemories: MemoryFact[] = memRes.value?.memories || memRes.value;
      result.memories = mergeByUpdatedAt(localMemories, remoteMemories);
    }
    if (
      convRes.status === "fulfilled" &&
      Array.isArray(convRes.value?.conversations || convRes.value)
    ) {
      const remoteConvs: Conversation[] = convRes.value?.conversations || convRes.value;
      result.conversations = mergeByUpdatedAt(localConversations, remoteConvs);
    }

    logger.info(
      "cloud_sync.completed",
      {
        tasksSynced: Boolean(result.tasks),
        memoriesSynced: Boolean(result.memories),
        conversationsSynced: Boolean(result.conversations),
      },
      { requestId, durationMs: Date.now() - startedAt }
    );
  } catch (err) {
    logger.warn("cloud_sync.failed", undefined, { requestId, durationMs: Date.now() - startedAt, err });
  }

  return result;
}

export async function pushTaskToCloud(task: Task): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;
  const requestId = createRequestId();
  try {
    await authedFetch(
      getApiUrl("/api/tasks"),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
      },
      false,
      requestId
    );
  } catch (err) {
    logger.warn("cloud_sync.push_task_failed", { taskId: task.id }, { requestId, err });
  }
}

export async function deleteTaskFromCloud(id: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;
  const requestId = createRequestId();
  try {
    await authedFetch(getApiUrl(`/api/tasks/${encodeURIComponent(id)}`), { method: "DELETE" }, false, requestId);
  } catch (err) {
    logger.warn("cloud_sync.delete_task_failed", { taskId: id }, { requestId, err });
  }
}

export async function pushMemoryToCloud(fact: MemoryFact): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;
  const requestId = createRequestId();
  try {
    await authedFetch(
      getApiUrl("/api/memories"),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fact),
      },
      false,
      requestId
    );
  } catch (err) {
    logger.warn("cloud_sync.push_memory_failed", { memoryId: fact.id }, { requestId, err });
  }
}

export async function deleteMemoryFromCloud(id: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;
  const requestId = createRequestId();
  try {
    await authedFetch(
      getApiUrl(`/api/memories/${encodeURIComponent(id)}`),
      { method: "DELETE" },
      false,
      requestId
    );
  } catch (err) {
    logger.warn("cloud_sync.delete_memory_failed", { memoryId: id }, { requestId, err });
  }
}
