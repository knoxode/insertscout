import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";

const deleteSampleUpload = mock(async () => "sample-1" as string | null);
const enqueueDeleteSample = mock(async () => {});
const requestProjectDeletionInDb = mock(async () => true);
const jobQueueAdd = mock(async () => ({}));

mock.module("@insertscout/db/operations/deletion", () => ({
  deleteSampleUpload,
  requestProjectDeletionInDb,
}));

mock.module("@insertscout/queue", () => ({
  enqueueDeleteSample,
  jobQueue: { add: jobQueueAdd },
}));

const { requestSampleDeletion } = await import(
  "../../packages/core/src/sample/requestDeletion"
);
const { requestProjectDeletion } = await import(
  "../../packages/core/src/project/transitions"
);

beforeEach(() => {
  deleteSampleUpload.mockClear();
  enqueueDeleteSample.mockClear();
  requestProjectDeletionInDb.mockClear();
  jobQueueAdd.mockClear();
});

afterAll(() => {
  mock.restore();
});

describe("requestSampleDeletion", () => {
  it("enqueues once when the transition succeeds", async () => {
    deleteSampleUpload.mockResolvedValueOnce("sample-1");
    await requestSampleDeletion("sample-1");
    expect(deleteSampleUpload).toHaveBeenCalledTimes(1);
    expect(enqueueDeleteSample).toHaveBeenCalledTimes(1);
  });

  it("does not enqueue when the transition is a no-op", async () => {
    deleteSampleUpload.mockResolvedValueOnce(null);
    await requestSampleDeletion("sample-1");
    expect(deleteSampleUpload).toHaveBeenCalledTimes(1);
    expect(enqueueDeleteSample).not.toHaveBeenCalled();
  });
});

describe("requestProjectDeletion", () => {
  it("enqueues once when the transition succeeds", async () => {
    requestProjectDeletionInDb.mockResolvedValueOnce(true);
    await requestProjectDeletion("project-1");
    expect(requestProjectDeletionInDb).toHaveBeenCalledTimes(1);
    expect(jobQueueAdd).toHaveBeenCalledTimes(1);
  });

  it("does not enqueue when the transition is a no-op", async () => {
    requestProjectDeletionInDb.mockResolvedValueOnce(false);
    await requestProjectDeletion("project-1");
    expect(requestProjectDeletionInDb).toHaveBeenCalledTimes(1);
    expect(jobQueueAdd).not.toHaveBeenCalled();
  });
});
