/**
 * Backwards-compatible import site for date/duration formatting.
 * Implementations live in `@insertscout/core/format/*` so the web UI and
 * worker share one definition.
 */
export {
  formatDate,
  formatDateTime,
  formatShortDate,
  formatTime,
} from "@insertscout/core/format/datetime";
export {
  durationSecondsBetween,
  formatDuration,
} from "@insertscout/core/format/duration";
