import { osculating } from './ephemeris.js';

// Dwarf planets and comets. Orbits come from published elements; sizes are exaggerated for readability.
// `table` bodies use the same JPL polynomial table as the planets; the rest use elements at a fixed epoch.
export const MINOR_BODIES = [
  { key: 'ceres', kind: 'dwarf', radius: 0.26, palette: ['#8a8782', '#5d5a56', '#b2aea8'],
    orbit: osculating({ a: 2.7670962, e: 0.0755347, i: 10.5879, node: 80.2689, omega: 73.5977, M: 291.4287, epoch: 2459600.5 }),
    info: { key: 'ceres', name: 'Ceres', kind: 'Dwarf planet', accent: '#b2aea8', diameterKm: 939,
      summary: 'The largest object in the asteroid belt and the only dwarf planet in the inner solar system. Bright patches inside Occator Crater are salt deposits.',
      stats: [['Diameter', '939 km'], ['From Sun', '414 M km (2.77 AU)'], ['Year', '4.6 Earth years'], ['Day', '9 h 4 min'], ['Moons', '0'], ['Temperature', '−105 °C average'], ['Gravity', '0.28 m/s²']] } },

  { key: 'pluto', kind: 'dwarf', table: 'pluto', radius: 0.3, palette: ['#c9a983', '#8d6b4a', '#e8d9c4'],
    info: { key: 'pluto', name: 'Pluto', kind: 'Dwarf planet', accent: '#e8d9c4', diameterKm: 2377,
      summary: 'Once the ninth planet, now the best-known dwarf planet in the Kuiper belt. It has a heart-shaped plain of nitrogen ice, mountains of water ice, and five moons, the largest being Charon.',
      stats: [['Diameter', '2,377 km'], ['From Sun', '5.9 B km (39.5 AU)'], ['Year', '248 Earth years'], ['Day', '6.4 Earth days'], ['Moons', '5'], ['Temperature', '−230 °C'], ['Gravity', '0.6 m/s²']] } },

  { key: 'eris', kind: 'dwarf', radius: 0.3, palette: ['#e3e5e8', '#c7ccd3', '#f6f7f9'],
    orbit: osculating({ a: 67.864, e: 0.43607, i: 44.04, node: 35.951, omega: 151.639, M: 205.9, epoch: 2459600.5 }),
    info: { key: 'eris', name: 'Eris', kind: 'Dwarf planet', accent: '#e3e5e8', diameterKm: 2326,
      summary: 'The most massive known dwarf planet, slightly smaller than Pluto but about 27% heavier. Its discovery in 2005 led to Pluto being reclassified.',
      stats: [['Diameter', '2,326 km'], ['From Sun', '10.1 B km (67.8 AU)'], ['Year', '559 Earth years'], ['Moons', '1'], ['Temperature', 'About −240 °C'], ['Gravity', '0.8 m/s²']] } },

  { key: 'halley', kind: 'comet', radius: 0.12, stretch: [1.5, 1, 1], palette: ['#4a4642', '#2f2c29', '#6b6560'],
    orbit: osculating({ a: 17.834, e: 0.96714, i: 162.26, node: 58.42, omega: 111.33, M: 0, epoch: 2446470.96 }),
    info: { key: 'halley', name: 'Halley', kind: 'Periodic comet', accent: '#8fd0ff', diameterKm: 11,
      summary: 'The most famous periodic comet, visible from Earth about every 75 years. It orbits backwards, against the direction of the planets, and its tail always points away from the Sun.',
      stats: [['Nucleus', '15 × 8 × 8 km'], ['Orbit', '0.59 to 35 AU'], ['Period', '75.3 years'], ['Last perihelion', '9 Feb 1986'], ['Next perihelion', '28 Jul 2061'], ['Direction', 'Retrograde']] } },

  { key: 'encke', kind: 'comet', radius: 0.1, stretch: [1.3, 1, 1], palette: ['#55504a', '#37332f', '#746d65'],
    orbit: osculating({ a: 2.2157, e: 0.8483, i: 11.78, node: 334.57, omega: 186.54, M: 0, epoch: 2460239.9 }),
    info: { key: 'encke', name: 'Encke', kind: 'Periodic comet', accent: '#9be3d0', diameterKm: 4.8,
      summary: 'Has the shortest period of any bright comet, circling the Sun every 3.3 years. It is the source of the Taurid meteor showers.',
      stats: [['Nucleus', 'About 5 km'], ['Orbit', '0.34 to 4.1 AU'], ['Period', '3.3 years'], ['Last perihelion', '22 Oct 2023'], ['Next perihelion', 'Early 2027']] } },

  { key: '67p', kind: 'comet', radius: 0.1, stretch: [1.4, 1, 0.9], palette: ['#4d4843', '#34302c', '#6e675f'],
    orbit: osculating({ a: 3.458, e: 0.6405, i: 3.8719, node: 36.33, omega: 22.15, M: 0, epoch: 2459521.5 }),
    info: { key: '67p', name: '67P', kind: 'Periodic comet', accent: '#c9b8a8', diameterKm: 4.1,
      summary: 'Comet 67P/Churyumov–Gerasimenko, visited by ESA’s Rosetta spacecraft, which orbited it for two years and landed the Philae probe in 2014. Its two-lobed shape suggests two bodies that merged gently.',
      stats: [['Nucleus', 'About 4 km'], ['Orbit', '1.24 to 5.7 AU'], ['Period', '6.4 years'], ['Last perihelion', '2 Nov 2021'], ['Next perihelion', '2028']] } },
];
