# Solar System Explorer

Three.js, vanilla JS (ES modules) and Vite.

    npm install
    npm run dev      # development server
    npm run build    # production build into dist/
    npm run preview  # serve the production build

Source layout: `src/core` (renderer, camera, scene), `src/solar-system` (Sun, Earth, Orbit),
`src/systems` (animation loop, starfield), `src/interface` (loading and error screen), `src/utils`.

## Credits

Earth surface texture: NASA Blue Marble (public domain), taken from the example images shipped in the `three-globe` npm package.
All other textures are generated procedurally at runtime.
