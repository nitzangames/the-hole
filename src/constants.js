export const HOLE_START_RADIUS = 0.8;  // start small (eats props/small trees/benches), grow into the rest
// Hole-size milestones, used ONLY for the satisfying "level-up" audio/haptic cue
// as the hole grows (NOT for gating what can be swallowed — that's size-based now).
export const TIER_THRESHOLDS = [0, 0.8, 1.3, 2.0, 2.9, 4.0];
export const MOVE_SPEED_BASE = 7;     // world units / sec at small size
export const MOVE_SPEED_PER_R = 0.6;  // extra speed per unit of radius
export const VEL_LERP = 0.15;         // velocity smoothing per frame (60fps ref)
export const GROW_LERP = 0.12;        // radius smoothing per frame
export const START_EXCLUSION = 3;     // no objects spawn within this radius of center (keep a few near the start)
