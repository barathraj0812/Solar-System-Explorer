import { Vector3 } from 'three';
import './styles/main.css';
import './styles/interface.css';
import { SceneManager } from './core/SceneManager.js';
import { SolarSystem } from './solar-system/SolarSystem.js';
import { Starfield } from './systems/Starfield.js';
import { AnimationSystem } from './systems/AnimationSystem.js';
import { SelectionSystem } from './systems/SelectionSystem.js';
import { LoadingScreen } from './interface/LoadingScreen.js';
import { InfoPanel } from './interface/InfoPanel.js';
import { SceneOverlay } from './interface/SceneOverlay.js';
import { TargetDock } from './interface/TargetDock.js';
import { SimulationControls } from './interface/SimulationControls.js';
import { LayerToggles } from './interface/LayerToggles.js';

const loading = new LoadingScreen(document.getElementById('loading'));
const hint = document.getElementById('hint');
const panelRoot = document.getElementById('panel');
let sceneManager = null;
let animation = null;
let selection = null;
let onKeyDown = null;

function showFailure(title, message) {
  animation?.stop();
  hint.classList.add('is-hidden');
  loading.showError(title, message);
}

function start() {
  const container = document.getElementById('app');
  sceneManager = new SceneManager(container);
  const cameraManager = sceneManager.cameraManager;

  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
  const starfield = new Starfield({ count: isTouchDevice ? 1200 : 2500 });
  const solarSystem = new SolarSystem({ beltCount: isTouchDevice ? 1600 : 3200 });
  loading.setStatus('Loading Earth imagery');
  sceneManager.add(starfield.points, solarSystem.group);

  const { selectables } = solarSystem;
  const simulation = new SimulationControls(document.getElementById('sim'), {
    onDateChange: (date) => solarSystem.setDate(date),
    onNow: () => solarSystem.setDate(new Date()),
  });
  let selected = null;
  let pickables = selectables;
  const pad = (n) => String(n).padStart(2, '0');

  // The belt isn't a clickable body, so its name tag is a plain extra label on the ring.
  const beltLabel = { name: 'Asteroid belt', position: new Vector3(0, 0, 37.3), priority: 9, visible: true };
  const overlay = new SceneOverlay(document.getElementById('overlay'), [...selectables, ...solarSystem.moonSelectables], [beltLabel]);
  const layers = new LayerToggles(document.getElementById('layers'), [
    { key: 'orbits', label: 'Orbits', shortcut: 'o', on: true },
    { key: 'labels', label: 'Labels', shortcut: 'l', on: true },
    { key: 'trails', label: 'Trails', shortcut: 't', on: false },
    { key: 'belt', label: 'Belt', shortcut: 'b', on: true },
  ], (key, value) => {
    if (key === 'orbits') solarSystem.setOrbitsVisible(value);
    else if (key === 'labels') overlay.setLabelsVisible(value);
    else if (key === 'belt') { solarSystem.setBeltVisible(value); beltLabel.visible = value; }
    else solarSystem.setTrailsVisible(value);
  });
  const dock = new TargetDock(document.getElementById('dock'), selectables, (item) => select(item));
  const panel = new InfoPanel(panelRoot, { onClose: () => select(null), onStep: (direction) => step(direction), onPick: (item) => select(item) });

  function describe(item) {
    if (item.parent) {
      const planet = item.parent;
      return { indexLabel: `${planet.info.name} · moon ${planet.moons.indexOf(item) + 1}/${planet.moons.length}`, relatedLabel: `${planet.info.name} system`, related: [planet, ...planet.moons] };
    }
    return { indexLabel: `${pad(selectables.indexOf(item) + 1)} / ${pad(selectables.length)}`, relatedLabel: 'Moons', related: item.moons };
  }

  function select(item) {
    if (item === selected) return;
    selected = item;
    const planet = item ? (item.parent || item) : null;
    dock.setSelected(planet);
    overlay.setSelected(item);
    solarSystem.showMoonOrbits(planet);
    // Moons can only be clicked while their planet's system is in focus.
    pickables = planet && planet.moons.length ? selectables.concat(planet.moons) : selectables;
    document.body.classList.toggle('has-panel', Boolean(item));
    if (!item) {
      cameraManager.release();
      cameraManager.setScreenOffset(0, 0);
      panel.hide();
      return;
    }
    hint.classList.add('is-hidden');
    cameraManager.focusOn(item.object, item.radius);
    panel.show(item, describe(item));
    // Keep the body clear of the panel: sideways on desktop, upwards on a bottom sheet.
    const bounds = panel.bounds;
    const sideLayout = window.innerWidth > 760;
    cameraManager.setScreenOffset(sideLayout ? bounds.width / 2 + 10 : 0, sideLayout ? 0 : bounds.height / 2);
  }

  function step(direction) {
    const list = selected?.parent ? selected.parent.moons : selectables;
    const index = selected ? list.indexOf(selected) : 0;
    select(list[(index + direction + list.length) % list.length]);
  }

  selection = new SelectionSystem({ domElement: sceneManager.renderer.domElement, camera: cameraManager.camera, getCandidates: () => pickables, onSelect: (item) => { if (item || selected) select(item); } });

  onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const onButton = event.target instanceof HTMLElement && event.target.closest('button');
    switch (event.key) {
      case ' ': if (!onButton) { event.preventDefault(); simulation.togglePause(); } break;
      case ',': simulation.slower(); break;
      case '.': simulation.faster(); break;
      case 'r': case 'R': simulation.toggleReverse(); break;
      case 'n': case 'N': solarSystem.setDate(new Date()); break;
      case 'o': case 'O': layers.toggle('orbits'); break;
      case 'l': case 'L': layers.toggle('labels'); break;
      case 't': case 'T': layers.toggle('trails'); break;
      case 'b': case 'B': layers.toggle('belt'); break;
      case 'Escape': if (selected) select(null); break;
      case 'ArrowRight': if (selected) step(1); break;
      case 'ArrowLeft': if (selected) step(-1); break;
      default: break;
    }
  };
  window.addEventListener('keydown', onKeyDown);

  animation = new AnimationSystem();
  animation.onError = (error) => {
    console.error(error);
    showFailure('Something went wrong', 'The 3D scene stopped unexpectedly. Reload to try again.');
  };
  animation.add((delta, elapsed) => {
    solarSystem.timeScale = simulation.timeScale;
    solarSystem.update(delta, elapsed);
    solarSystem.updateView(cameraManager.camera, container.clientHeight, sceneManager.renderer.instance.getPixelRatio());
    simulation.setClock(solarSystem.date);
    const planet = selected ? (selected.parent || selected) : null;
    const distance = planet?.getDistanceAU?.();
    panel.setLive(distance === undefined ? null : `${distance.toFixed(3)} AU`);
    sceneManager.render(delta);
    overlay.update(cameraManager.camera, container.clientWidth, container.clientHeight);
  });

  sceneManager.renderer.domElement.addEventListener('webglcontextlost', () =>
    showFailure('Graphics context lost', 'The browser stopped the 3D view, often because of memory pressure. Reload to continue.'));
  sceneManager.renderer.domElement.addEventListener('pointerdown', () => hint.classList.add('is-hidden'), { once: true });

  solarSystem.updateView(cameraManager.camera, container.clientHeight, sceneManager.renderer.instance.getPixelRatio());
  sceneManager.render();
  overlay.update(cameraManager.camera, container.clientWidth, container.clientHeight);
  animation.start();
  // Wait for two frames so the first image is on screen before the loader fades.
  solarSystem.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => loading.hide())));
}

try {
  start();
} catch (error) {
  console.error(error);
  const noWebGL = /WebGL/i.test(error.message);
  showFailure(
    noWebGL ? '3D view unavailable' : 'Could not start',
    noWebGL
      ? 'This browser or device cannot run WebGL. Try enabling hardware acceleration, updating your browser, or using Chrome or Firefox.'
      : 'An unexpected error stopped the scene from loading. Reload to try again.',
  );
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    animation?.stop();
    selection?.dispose();
    if (onKeyDown) window.removeEventListener('keydown', onKeyDown);
    sceneManager?.dispose();
  });
}
