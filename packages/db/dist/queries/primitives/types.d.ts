export type StorageAPICombinedReferenceLookup = {
    ok: true;
    path: string;
} | {
    ok: false;
    reason: "NOT_FOUND" | "UNAUTHORIZED";
    message: string;
};
