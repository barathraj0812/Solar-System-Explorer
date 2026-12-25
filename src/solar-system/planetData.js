// Visual scale only. Radii and distances are compressed so every planet stays readable.
// `type` picks the procedural texture style: 'rocky' (cratered) or 'gas' (smooth bands).
export const PLANET_DATA = [
  { key: 'mercury', radius: 0.35, orbitRadius: 9,  startAngle: 0.8, tilt: 0.03, spin: 0.3,  type: 'rocky', palette: ['#8f8981', '#5f5a54', '#b8b1a6'] },
  { key: 'venus',   radius: 0.85, orbitRadius: 14, startAngle: 3.9, tilt: 177,  spin: -0.1, type: 'gas',   palette: ['#e8c88a', '#d9b06a', '#f1dcae'] },
  { key: 'earth',   radius: 0.9,  orbitRadius: 22, startAngle: 0 },
  { key: 'mars',    radius: 0.5,  orbitRadius: 30, startAngle: 2.2, tilt: 25.2, spin: 0.55, type: 'rocky', palette: ['#c1553a', '#8e3a25', '#d98a62'], polarCaps: true },
  { key: 'jupiter', radius: 2.2,  orbitRadius: 44, startAngle: 5.1, tilt: 3.1,  spin: 1.2,  type: 'gas',   palette: ['#d8b48c', '#b5835a', '#efe0c8', '#9c6b4a'], spot: true },
  { key: 'saturn',  radius: 1.9,  orbitRadius: 58, startAngle: 1.4, tilt: 26.7, spin: 1.0,  type: 'gas',   palette: ['#e5d3a1', '#cdb27a', '#f2e6c4'], rings: { inner: 1.35, outer: 2.35 } },
  { key: 'uranus',  radius: 1.3,  orbitRadius: 71, startAngle: 4.4, tilt: 97.8, spin: 0.7,  type: 'gas',   palette: ['#a6e3e8', '#8fd3dc', '#b8eef0'] },
  { key: 'neptune', radius: 1.25, orbitRadius: 83, startAngle: 2.9, tilt: 28.3, spin: 0.75, type: 'gas',   palette: ['#3f64e8', '#2d4cc2', '#5a7df2'] },
];
