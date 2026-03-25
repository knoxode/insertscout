const RETENTION_DAYS = 365;
export function computeRetentionExpiry() {
    const now = new Date();
    now.setDate(now.getDate() + RETENTION_DAYS);
    return now;
}
