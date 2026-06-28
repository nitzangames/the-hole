export function vibrate(ms, enabled) {
  if (enabled && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
}
