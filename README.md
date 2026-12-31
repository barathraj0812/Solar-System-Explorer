# Solar System Explorer

Three.js, vanilla JS (ES modules) and Vite.

    npm install
    npm run dev      # development server
    npm run build    # production build into dist/
    npm run preview  # serve the production build

Source layout: `src/core` (renderer, camera, scene), `src/solar-system` (Sun, Earth, Orbit),
`src/systems` (animation loop, starfield), `src/interface` (loading and error screen), `src/utils`.

## Credits

- Earth: NASA Blue Marble (public domain), from the example images shipped in the `three-globe` npm package.
- Venus, Mars, Jupiter, Saturn, Neptune, Pluto and the moons Io, Europa, Ganymede, Phobos, Deimos, Enceladus, Rhea and Titan: surface maps from NASA/JPL-Caltech via the NASA 3D Resources repository (https://github.com/nasa/NASA-3D-Resources, free and without copyright). Missing-data patches in the Io and Rhea maps are covered with generated terrain.
- Mercury, Uranus, Ceres, the Moon and the other moons use generated surfaces (no suitable global NASA map was available).
- Planet positions: JPL approximate Keplerian elements (1800 to 2050). Spacecraft routes: published flyby dates plus NASA, JPL and Heavens-Above tracking values; the long coasting legs are straight lines, and Pioneer 10's heading is approximate.
