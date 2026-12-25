// Reference facts shown in the info panel. Moon counts change as new moons are confirmed.
export const SUN_INFO = {
  key: 'sun', name: 'Sun', kind: 'G-type main-sequence star', accent: '#ffb347', diameterKm: 1392700,
  summary: 'The star at the centre of the solar system. Its gravity holds every planet in orbit, and its light and heat power almost all life on Earth.',
  stats: [['Diameter', '1,392,700 km'], ['Mass share', '99.86% of the system'], ['Surface temp', '5,500 °C'], ['Core temp', '15 million °C'], ['Age', '4.6 billion years'], ['Rotation', '25 to 35 Earth days']],
};

export const PLANET_INFO = {
  mercury: { key: 'mercury', name: 'Mercury', kind: 'Terrestrial planet', accent: '#b8b1a6', diameterKm: 4879,
    summary: 'The smallest planet and the closest to the Sun. With almost no atmosphere, its surface swings between extreme heat and bitter cold.',
    stats: [['Diameter', '4,879 km'], ['From Sun', '57.9 M km (0.39 AU)'], ['Year', '88 Earth days'], ['Day', '176 Earth days'], ['Moons', '0'], ['Temperature', '−180 to 430 °C'], ['Gravity', '3.7 m/s²']] },
  venus: { key: 'venus', name: 'Venus', kind: 'Terrestrial planet', accent: '#e8c88a', diameterKm: 12104,
    summary: 'Almost Earth’s size, but wrapped in thick carbon dioxide clouds that trap heat, making it the hottest planet. It spins backwards compared with most planets.',
    stats: [['Diameter', '12,104 km'], ['From Sun', '108 M km (0.72 AU)'], ['Year', '225 Earth days'], ['Day', '117 Earth days'], ['Moons', '0'], ['Temperature', '465 °C'], ['Gravity', '8.9 m/s²']] },
  earth: { key: 'earth', name: 'Earth', kind: 'Terrestrial planet', accent: '#5b94ff', diameterKm: 12742,
    summary: 'The only world known to harbour life. Liquid water covers about 71% of its surface, and its atmosphere shields and warms it.',
    stats: [['Diameter', '12,742 km'], ['From Sun', '149.6 M km (1.00 AU)'], ['Year', '365.25 days'], ['Day', '24 hours'], ['Moons', '1'], ['Temperature', '15 °C average'], ['Gravity', '9.8 m/s²']] },
  mars: { key: 'mars', name: 'Mars', kind: 'Terrestrial planet', accent: '#d9694a', diameterKm: 6779,
    summary: 'A cold desert world with iron-rich red dust, polar ice caps and Olympus Mons, the tallest volcano in the solar system.',
    stats: [['Diameter', '6,779 km'], ['From Sun', '228 M km (1.52 AU)'], ['Year', '687 Earth days'], ['Day', '24 h 37 min'], ['Moons', '2'], ['Temperature', '−65 °C average'], ['Gravity', '3.7 m/s²']] },
  jupiter: { key: 'jupiter', name: 'Jupiter', kind: 'Gas giant', accent: '#d8b48c', diameterKm: 139820,
    summary: 'The largest planet, with banded clouds and the Great Red Spot, a storm that has raged for centuries. It holds more mass than all other planets combined.',
    stats: [['Diameter', '139,820 km'], ['From Sun', '778 M km (5.20 AU)'], ['Year', '11.9 Earth years'], ['Day', '9 h 56 min'], ['Moons', '95+'], ['Temperature', '−110 °C cloud tops'], ['Gravity', '24.8 m/s²']] },
  saturn: { key: 'saturn', name: 'Saturn', kind: 'Gas giant', accent: '#e5d3a1', diameterKm: 116460,
    summary: 'A gas giant famous for its broad rings of ice and rock. Its average density is lower than water’s.',
    stats: [['Diameter', '116,460 km'], ['From Sun', '1.43 B km (9.58 AU)'], ['Year', '29.4 Earth years'], ['Day', '10 h 33 min'], ['Moons', '270+'], ['Temperature', '−140 °C cloud tops'], ['Gravity', '10.4 m/s²']] },
  uranus: { key: 'uranus', name: 'Uranus', kind: 'Ice giant', accent: '#8fd3dc', diameterKm: 50724,
    summary: 'An ice giant that rotates on its side, tilted about 98°, so its poles take turns facing the Sun during its 84-year orbit.',
    stats: [['Diameter', '50,724 km'], ['From Sun', '2.87 B km (19.2 AU)'], ['Year', '84 Earth years'], ['Day', '17 h 14 min'], ['Moons', '29'], ['Temperature', '−195 °C'], ['Gravity', '8.7 m/s²']] },
  neptune: { key: 'neptune', name: 'Neptune', kind: 'Ice giant', accent: '#5a7df2', diameterKm: 49244,
    summary: 'The most distant planet, a deep-blue ice giant with the fastest winds in the solar system, measured above 2,000 km/h.',
    stats: [['Diameter', '49,244 km'], ['From Sun', '4.50 B km (30.1 AU)'], ['Year', '165 Earth years'], ['Day', '16 h 6 min'], ['Moons', '16'], ['Temperature', '−200 °C'], ['Gravity', '11.2 m/s²']] },
};
