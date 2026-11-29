// TUMBLEWORKS configuration: world size, materials, tools and challenges.
// Every number here is tuned for a 1280x720 arena with a fixed 1/60s step.
export const ARENA = { width: 1280, height: 720, floorY: 640, gravityEarth: 1500, gravityMoon: 260 };

export const MATERIALS = {
  wood:   { density: 0.0016, restitution: 0.18, friction: 0.55, fill: '#c98f4a', dark: '#8a5a22', light: '#e8b878', label: 'Wood' },
  steel:  { density: 0.0052, restitution: 0.12, friction: 0.32, fill: '#8d99ae', dark: '#4d586e', light: '#c3cede', label: 'Steel' },
  rubber: { density: 0.0011, restitution: 0.82, friction: 0.85, fill: '#e5484d', dark: '#9c1f24', light: '#ff8a80', label: 'Rubber' },
  glass:  { density: 0.0014, restitution: 0.35, friction: 0.12, fill: '#9fd8ef', dark: '#5aa7c9', light: '#d8f2ff', label: 'Glass' },
  stone:  { density: 0.0042, restitution: 0.05, friction: 0.75, fill: '#7d7a74', dark: '#4c4a45', light: '#a9a59c', label: 'Stone' },
  sand:   { density: 0.0009, restitution: 0.05, friction: 0.60, fill: '#e8c86a', dark: '#b3923a', light: '#f7e39a', label: 'Sand' },
  bomb:   { density: 0.0018, restitution: 0.25, friction: 0.45, fill: '#2b2b33', dark: '#101014', light: '#5a5a68', label: 'Bomb' },
  target: { density: 0.0016, restitution: 0.18, friction: 0.55, fill: '#e5484d', dark: '#9c1f24', light: '#ff8a80', label: 'Target' },
};

export const TOOLS = [
  { id: 'grab',  name: 'Grab',  key: '1' },
  { id: 'ball',  name: 'Ball',  key: '2' },
  { id: 'crate', name: 'Crate', key: '3' },
  { id: 'plank', name: 'Plank', key: '4' },
  { id: 'wheel', name: 'Wheel', key: '5' },
  { id: 'sand',  name: 'Sand',  key: '6' },
  { id: 'bomb',  name: 'Bomb',  key: '7' },
  { id: 'erase', name: 'Erase', key: '8' },
];

export const CHALLENGES = {
  free:   { name: 'Free Play',      goal: 'Build anything. Knock things over, stack them high, blow them up.' },
  tower:  { name: 'Topple Tower',   goal: 'Knock the red TARGET crate off its platform!' },
  bridge: { name: 'Bridge Gap',     goal: 'Bridge the gap so a ball can roll to the flag!' },
  star:   { name: 'Reach the Star', goal: 'Touch the golden star with any part!' },
};

export const PHYSICS = {
  step: 1 / 60,
  substeps: 2,
  iterations: 4,
  maxBodies: 260,
  maxSand: 160,
  sleepSpeed: 6,
  bombRadius: 190,
  bombPower: 620,
  bombFuse: 1.6,
  dragStiffness: 0.045,
};

export const SCORE = { impactPerJoule: 1, challengeBonus: 500, starBonus: 750, towerBonus: 600, bridgeBonus: 650 };
