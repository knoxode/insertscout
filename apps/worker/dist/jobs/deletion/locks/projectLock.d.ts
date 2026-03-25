export declare function withProjectLock<T>(projectId: string, fn: () => Promise<T>): Promise<T>;
