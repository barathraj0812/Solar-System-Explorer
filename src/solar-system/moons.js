// Visual scale only: moon sizes, distances and periods are compressed so they stay readable.
// `seconds` is the visual orbit time at 1x speed. `info` holds the reference facts for the panel.
const rock = (name, parent, accent, diameterKm, summary, stats) => ({
  key: name.toLowerCase(), name, kind: `Moon of ${parent}`, accent, diameterKm, summary, stats,
});

export const MOON_DATA = [
  { key: 'moon', parent: 'earth', radius: 0.25, orbitRadius: 2.6, seconds: 14, start: 1.0, inclination: 5.1, palette: ['#a8a49e', '#6f6b66', '#c9c5bd'],
    info: rock('Moon', 'Earth', '#c9c5bd', 3474, 'Earth’s only natural satellite. It always shows the same face to Earth, and its gravity drives the ocean tides.',
      [['Diameter', '3,474 km'], ['Orbits', 'Earth'], ['Distance', '384,400 km'], ['Orbital period', '27.3 days'], ['Temperature', '−173 to 127 °C'], ['Gravity', '1.6 m/s²']]) },

  { key: 'phobos', parent: 'mars', radius: 0.08, orbitRadius: 1.0, seconds: 3, start: 0.4, palette: ['#7a6e64', '#554b43', '#9a8d82'],
    info: rock('Phobos', 'Mars', '#9a8d82', 22.2, 'The larger, closer of Mars’s two small, lumpy moons. It circles Mars in under eight hours and is slowly spiralling inward.',
      [['Diameter', '22 km'], ['Orbits', 'Mars'], ['Distance', '9,376 km'], ['Orbital period', '7.7 hours'], ['Gravity', '0.006 m/s²']]) },
  { key: 'deimos', parent: 'mars', radius: 0.06, orbitRadius: 1.6, seconds: 7, start: 3.1, palette: ['#85796e', '#5c524a', '#a3978b'],
    info: rock('Deimos', 'Mars', '#a3978b', 12.4, 'The smaller, outer moon of Mars, a smooth-looking, irregular rock that drifts slowly across the Martian sky.',
      [['Diameter', '12 km'], ['Orbits', 'Mars'], ['Distance', '23,463 km'], ['Orbital period', '30.3 hours'], ['Gravity', '0.003 m/s²']]) },

  { key: 'io', parent: 'jupiter', radius: 0.22, orbitRadius: 3.6, seconds: 4, start: 0.5, palette: ['#e4cf6a', '#c79a3a', '#f2e9a8'],
    info: rock('Io', 'Jupiter', '#e4cf6a', 3643, 'The most volcanically active body in the solar system, with hundreds of volcanoes powered by tidal heating from Jupiter.',
      [['Diameter', '3,643 km'], ['Orbits', 'Jupiter'], ['Distance', '422,000 km'], ['Orbital period', '1.77 days'], ['Gravity', '1.8 m/s²']]) },
  { key: 'europa', parent: 'jupiter', radius: 0.2, orbitRadius: 4.5, seconds: 7, start: 2.4, palette: ['#d8cdb8', '#a88b6c', '#efe7d6'],
    info: rock('Europa', 'Jupiter', '#d8cdb8', 3122, 'An ice-covered moon with a global ocean of liquid water beneath its shell, one of the best places to look for life beyond Earth.',
      [['Diameter', '3,122 km'], ['Orbits', 'Jupiter'], ['Distance', '671,000 km'], ['Orbital period', '3.55 days'], ['Gravity', '1.3 m/s²']]) },
  { key: 'ganymede', parent: 'jupiter', radius: 0.32, orbitRadius: 5.7, seconds: 11, start: 4.6, palette: ['#8f8577', '#6b6358', '#b5ab9c'],
    info: rock('Ganymede', 'Jupiter', '#b5ab9c', 5268, 'The largest moon in the solar system, bigger than Mercury, and the only moon known to have its own magnetic field.',
      [['Diameter', '5,268 km'], ['Orbits', 'Jupiter'], ['Distance', '1.07 M km'], ['Orbital period', '7.15 days'], ['Gravity', '1.4 m/s²']]) },
  { key: 'callisto', parent: 'jupiter', radius: 0.29, orbitRadius: 7, seconds: 17, start: 1.7, palette: ['#6a5f55', '#473f38', '#8b7f72'],
    info: rock('Callisto', 'Jupiter', '#8b7f72', 4821, 'A heavily cratered, ancient moon whose surface has barely changed in billions of years.',
      [['Diameter', '4,821 km'], ['Orbits', 'Jupiter'], ['Distance', '1.88 M km'], ['Orbital period', '16.7 days'], ['Gravity', '1.2 m/s²']]) },

  { key: 'enceladus', parent: 'saturn', radius: 0.14, orbitRadius: 5.3, seconds: 5, start: 0.9, palette: ['#f1f4f7', '#dfe6ec', '#ffffff'],
    info: rock('Enceladus', 'Saturn', '#dfe6ec', 504, 'A small icy moon whose south pole erupts geysers of water vapour and ice, feeding Saturn’s E ring.',
      [['Diameter', '504 km'], ['Orbits', 'Saturn'], ['Distance', '238,000 km'], ['Orbital period', '1.37 days'], ['Gravity', '0.11 m/s²']]) },
  { key: 'rhea', parent: 'saturn', radius: 0.18, orbitRadius: 6.4, seconds: 9, start: 3.3, palette: ['#bfbab3', '#8d8984', '#dcd8d1'],
    info: rock('Rhea', 'Saturn', '#dcd8d1', 1527, 'Saturn’s second-largest moon, a bright world of ice and rock heavily scarred by craters.',
      [['Diameter', '1,527 km'], ['Orbits', 'Saturn'], ['Distance', '527,000 km'], ['Orbital period', '4.52 days'], ['Gravity', '0.26 m/s²']]) },
  { key: 'titan', parent: 'saturn', radius: 0.3, orbitRadius: 8.2, seconds: 16, start: 5.2, palette: ['#d9a441', '#b5812a', '#e8c476'],
    info: rock('Titan', 'Saturn', '#e8c476', 5150, 'The only moon with a thick atmosphere, and the only other world known with liquid on its surface: lakes and seas of methane and ethane.',
      [['Diameter', '5,150 km'], ['Orbits', 'Saturn'], ['Distance', '1.22 M km'], ['Orbital period', '15.9 days'], ['Temperature', '−179 °C'], ['Gravity', '1.4 m/s²']]) },

  { key: 'titania', parent: 'uranus', radius: 0.2, orbitRadius: 3.3, seconds: 9, start: 1.2, palette: ['#9a9590', '#6d6964', '#b9b5b0'],
    info: rock('Titania', 'Uranus', '#b9b5b0', 1577, 'The largest moon of Uranus, marked by huge canyons and fault valleys.',
      [['Diameter', '1,577 km'], ['Orbits', 'Uranus'], ['Distance', '436,000 km'], ['Orbital period', '8.71 days'], ['Gravity', '0.38 m/s²']]) },
  { key: 'oberon', parent: 'uranus', radius: 0.19, orbitRadius: 4.2, seconds: 13, start: 4.0, palette: ['#8a817a', '#5e5651', '#a89f97'],
    info: rock('Oberon', 'Uranus', '#a89f97', 1523, 'The outermost large moon of Uranus, an old, cratered world of ice and dark rock.',
      [['Diameter', '1,523 km'], ['Orbits', 'Uranus'], ['Distance', '584,000 km'], ['Orbital period', '13.5 days'], ['Gravity', '0.35 m/s²']]) },

  { key: 'triton', parent: 'neptune', radius: 0.26, orbitRadius: 3.4, seconds: 10, start: 2.0, inclination: 157, palette: ['#d9cfc8', '#b99a95', '#efe8e3'],
    info: rock('Triton', 'Neptune', '#efe8e3', 2707, 'Neptune’s largest moon orbits backwards, which suggests it was captured from the Kuiper Belt. It has nitrogen geysers and is slowly spiralling inward.',
      [['Diameter', '2,707 km'], ['Orbits', 'Neptune'], ['Distance', '355,000 km'], ['Orbital period', '5.88 days (retrograde)'], ['Temperature', '−235 °C'], ['Gravity', '0.78 m/s²']]) },
];
