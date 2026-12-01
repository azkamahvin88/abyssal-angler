// Depth zones of the trench. Deeper means darker water, faster fish,
// denser mines, and richer catches. Zone index 0..3.

export const ZONES = [
  {
    name: 'SUNLIT',
    short: 'Z1',
    minDepth: 0,
    maxDepth: 100,
    top: '#0e5a7d',
    bottom: '#07304a',
    rayAlpha: 0.16,
    fishSpeed: 1.0,
    spawnGap: 1.15,
    mineChance: 0.10,
    jellyChance: 0.05,
    goldChance: 0.0,
    rareChance: 0.12,
  },
  {
    name: 'TWILIGHT',
    short: 'Z2',
    minDepth: 100,
    maxDepth: 300,
    top: '#0a3358',
    bottom: '#041632',
    rayAlpha: 0.08,
    fishSpeed: 1.25,
    spawnGap: 0.95,
    mineChance: 0.16,
    jellyChance: 0.10,
    goldChance: 0.0,
    rareChance: 0.2,
  },
  {
    name: 'MIDNIGHT',
    short: 'Z3',
    minDepth: 300,
    maxDepth: 600,
    top: '#061d38',
    bottom: '#020a1c',
    rayAlpha: 0.03,
    fishSpeed: 1.5,
    spawnGap: 0.8,
    mineChance: 0.24,
    jellyChance: 0.16,
    goldChance: 0.08,
    rareChance: 0.26,
  },
  {
    name: 'ABYSS',
    short: 'Z4',
    minDepth: 600,
    maxDepth: Infinity,
    top: '#020a18',
    bottom: '#000000',
    rayAlpha: 0.0,
    fishSpeed: 1.8,
    spawnGap: 0.65,
    mineChance: 0.32,
    jellyChance: 0.22,
    goldChance: 0.16,
    rareChance: 0.3,
  },
];

export function zoneForDepth(depthMeters) {
  for (let i = 0; i < ZONES.length; i++) {
    if (depthMeters < ZONES[i].maxDepth) return i;
  }
  return ZONES.length - 1;
}

export function zoneName(depthMeters) {
  return ZONES[zoneForDepth(depthMeters)].name;
}

// Depth in meters grows as the diver swims down the water column.
// One screen of vertical travel is worth 40 meters of depth.
export const METERS_PER_PIXEL = 40 / 480;

export function depthAt(worldY) {
  return Math.max(0, worldY * METERS_PER_PIXEL);
}
