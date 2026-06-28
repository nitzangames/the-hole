export const HOLE_START_RADIUS = 1.3;
// Index = tier (1..5); radius needed for the hole to be able to swallow that tier.
export const TIER_THRESHOLDS = [0, 1.2, 2.0, 3.2, 4.8, 7.0];
export const MOVE_SPEED_BASE = 7;     // world units / sec at small size
export const MOVE_SPEED_PER_R = 0.6;  // extra speed per unit of radius
export const VEL_LERP = 0.15;         // velocity smoothing per frame (60fps ref)
export const GROW_LERP = 0.12;        // radius smoothing per frame
export const START_EXCLUSION = 4;     // no objects spawn within this radius of center
