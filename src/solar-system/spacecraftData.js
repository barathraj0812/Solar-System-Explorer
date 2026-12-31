// Each probe leaves Earth on its launch date, passes the listed planets on their flyby dates (positions come from
// the same ephemeris as the planets), then coasts outward on a straight line. The outward leg is anchored to
// tracking data: a distance from the Sun on a reference date, plus a heading.
//   heading.mode 'position': ecliptic longitude and latitude of the spacecraft as seen from the Sun.
//   heading.mode 'ray': leave the last flyby planet radially, climbing at `latitude` degrees out of the ecliptic.
// Reference values come from NASA/JPL and Heavens-Above tracking pages (snapshot dated 29 May 2026).
export const SPACECRAFT = [
  { key: 'voyager1', launch: '1977-09-05', radius: 0.06, color: '#ffd27f',
    waypoints: [{ date: '1979-03-05', body: 'jupiter' }, { date: '1980-11-12', body: 'saturn' }],
    outbound: { refDate: '2026-05-29', distanceAU: 170.691, heading: { mode: 'position', longitude: 255.8, latitude: 35.1 } },
    signalLost: null, speedKms: 16.92,
    info: { key: 'voyager1', name: 'Voyager 1', kind: 'Interstellar probe', accent: '#ffd27f',
      summary: 'The most distant human-made object. It flew past Jupiter and Saturn, and in 2012 became the first spacecraft to enter interstellar space. It carries the Golden Record.',
      stats: [['Launched', '5 Sep 1977'], ['Visited', 'Jupiter 1979, Saturn 1980'], ['Speed', '16.9 km/s'], ['Heading', 'Ophiuchus, 35° north'], ['Status', 'Operating'], ['Interstellar', 'Since Aug 2012']] } },

  { key: 'voyager2', launch: '1977-08-20', radius: 0.06, color: '#9fd8ff',
    waypoints: [{ date: '1979-07-09', body: 'jupiter' }, { date: '1981-08-25', body: 'saturn' }, { date: '1986-01-24', body: 'uranus' }, { date: '1989-08-25', body: 'neptune' }],
    outbound: { refDate: '2026-05-29', distanceAU: 142.897, heading: { mode: 'ray', latitude: -48 } },
    signalLost: null, speedKms: 15.26,
    info: { key: 'voyager2', name: 'Voyager 2', kind: 'Interstellar probe', accent: '#9fd8ff',
      summary: 'The only spacecraft to have visited all four giant planets. It entered interstellar space in November 2018 and is heading south of the ecliptic toward Pavo.',
      stats: [['Launched', '20 Aug 1977'], ['Visited', 'Jupiter, Saturn, Uranus, Neptune'], ['Speed', '15.3 km/s'], ['Heading', 'Pavo, 48° south'], ['Status', 'Operating'], ['Interstellar', 'Since Nov 2018']] } },

  { key: 'newhorizons', launch: '2006-01-19', radius: 0.06, color: '#ff9d7a',
    waypoints: [{ date: '2007-02-28', body: 'jupiter' }, { date: '2015-07-14', body: 'pluto' }],
    outbound: { refDate: '2026-05-29', distanceAU: 64.668, heading: { mode: 'position', longitude: 286, latitude: 2.5 } },
    signalLost: null, speedKms: 13.58,
    info: { key: 'newhorizons', name: 'New Horizons', kind: 'Kuiper belt probe', accent: '#ff9d7a',
      summary: 'Flew past Pluto in July 2015, the first close look at the dwarf planet, then past the Kuiper belt object Arrokoth in 2019. It is still travelling through the Kuiper belt.',
      stats: [['Launched', '19 Jan 2006'], ['Visited', 'Jupiter 2007, Pluto 2015, Arrokoth 2019'], ['Speed', '13.6 km/s'], ['Heading', 'Sagittarius'], ['Status', 'Operating']] } },

  { key: 'pioneer10', launch: '1972-03-03', radius: 0.06, color: '#b8e6a0',
    waypoints: [{ date: '1973-12-04', body: 'jupiter' }],
    outbound: { refDate: '2026-05-29', distanceAU: 141.086, heading: { mode: 'position', longitude: 80, latitude: 2.7 } },
    signalLost: '2003-01-23', speedKms: 11.87,
    info: { key: 'pioneer10', name: 'Pioneer 10', kind: 'Silent probe', accent: '#b8e6a0',
      summary: 'The first spacecraft to cross the asteroid belt and fly past Jupiter. Its last signal arrived in January 2003, so its position is extrapolated. It is coasting toward Taurus.',
      stats: [['Launched', 'Mar 1972'], ['Visited', 'Jupiter 1973'], ['Speed', '11.9 km/s'], ['Heading', 'Taurus (approximate)'], ['Status', 'Contact lost, Jan 2003']] } },
];
