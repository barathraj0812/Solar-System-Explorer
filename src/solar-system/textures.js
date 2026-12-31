import { TextureLoader, SRGBColorSpace } from 'three';

// NASA surface maps bundled with the app (src/assets/textures). Bodies without a file keep their generated surface.
const urls = import.meta.glob('../assets/textures/*.jpg', { eager: true, query: '?url', import: 'default' });
const byName = Object.fromEntries(Object.entries(urls).map(([path, url]) => [path.split('/').pop().replace('.jpg', ''), url]));
const loader = new TextureLoader();

/** Swaps the NASA map for `name` into a material. If it is missing or fails, the generated surface stays (and a failure is logged). */
export async function applyRealTexture(material, name) {
  const url = byName[name];
  if (!url) return false;
  try {
    const texture = await loader.loadAsync(url);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const previous = material.map;
    material.map = texture;
    material.needsUpdate = true;
    previous?.dispose();
    return true;
  } catch (error) {
    console.warn(`The ${name} texture failed to load, keeping the generated surface.`, error);
    return false;
  }
}
