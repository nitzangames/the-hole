export const SAVE_VERSION = 1;
export const SAVE_KEY = 'the-hole:save:v1';

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    gold: 0,
    fulfilledNbucksReceipts: [],
    levels: {},
    skins: { owned: ['classic'], equipped: 'classic' },
    shapes: { owned: ['classic'], equipped: 'classic' }, // unlockable hole silhouettes
    settings: { muted: false, haptics: true },
  };
}

export function serialize(s) { return JSON.stringify(s); }

export function deserialize(blob) {
  if (!blob) return defaultSave();
  let p; try { p = JSON.parse(blob); } catch { return defaultSave(); }
  if (!p || p.version !== SAVE_VERSION) return defaultSave();
  const d = defaultSave();
  return {
    version: SAVE_VERSION,
    gold: typeof p.gold === 'number' ? p.gold : 0,
    fulfilledNbucksReceipts: Array.isArray(p.fulfilledNbucksReceipts)
      ? p.fulfilledNbucksReceipts.filter(id => typeof id === 'string')
      : [],
    levels: { ...(p.levels && typeof p.levels === 'object' ? p.levels : {}) },
    skins: {
      owned: Array.isArray(p.skins?.owned) ? Array.from(new Set(['classic', ...p.skins.owned])) : ['classic'],
      equipped: typeof p.skins?.equipped === 'string' ? p.skins.equipped : 'classic',
    },
    // shapes was added post-launch of the save format: default it when missing
    shapes: {
      owned: Array.isArray(p.shapes?.owned) ? Array.from(new Set(['classic', ...p.shapes.owned])) : ['classic'],
      equipped: typeof p.shapes?.equipped === 'string' ? p.shapes.equipped : 'classic',
    },
    settings: { ...d.settings, ...(p.settings || {}) },
  };
}

export async function load() {
  const sdk = (typeof window !== 'undefined' && window.PlaySDK) || null;
  if (sdk?.load) { try { const b = await sdk.load(SAVE_KEY); if (b) return deserialize(b); } catch {} }
  if (typeof localStorage !== 'undefined') return deserialize(localStorage.getItem(SAVE_KEY));
  return defaultSave();
}

export async function save(state) {
  const blob = serialize(state);
  const sdk = (typeof window !== 'undefined' && window.PlaySDK) || null;
  if (sdk?.save) { try { await sdk.save(SAVE_KEY, blob); } catch {} }
  if (typeof localStorage !== 'undefined') localStorage.setItem(SAVE_KEY, blob);
}
