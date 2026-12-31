import { Vector3 } from 'three';
import './styles/main.css';
import './styles/interface.css';
import { SceneManager } from './core/SceneManager.js';
import { SolarSystem } from './solar-system/SolarSystem.js';
import { Starfield } from './systems/Starfield.js';
import { AnimationSystem } from './systems/AnimationSystem.js';
import { SelectionSystem } from './systems/SelectionSystem.js';
import { FpsMeter } from './systems/FpsMeter.js';
import { LoadingScreen } from './interface/LoadingScreen.js';
import { InfoPanel } from './interface/InfoPanel.js';
import { SceneOverlay } from './interface/SceneOverlay.js';
import { TargetDock } from './interface/TargetDock.js';
import { SimulationControls } from './interface/SimulationControls.js';
import { LayerToggles } from './interface/LayerToggles.js';
import { HelpDialog } from './interface/HelpDialog.js';
import { SettingsDialog } from './interface/SettingsDialog.js';
import { TourGuide } from './interface/TourGuide.js';
import { TOUR_STOPS } from './interface/tourStops.js';
import { Toast } from './interface/Toast.js';
import { parseState, buildLink, DEFAULT_LAYERS } from './utils/urlState.js';

const QUALITY = {
  low: { label: 'Low', description: 'Lowest resolution, fewer stars and rocks. Best for phones and older graphics.', pixelRatio: 1, density: 0.35, stars: 0.5 },
  medium: { label: 'Medium', description: 'A balance of sharpness and speed.', pixelRatio: 1.5, density: 0.7, stars: 0.8 },
  high: { label: 'High', description: 'The sharpest image, with every star and rock.', pixelRatio: 2, density: 1, stars: 1 },
};

const store = {
  get(key) {
    try { return window.localStorage.getItem(key); } catch (error) { console.warn('Saved settings are unavailable.', error); return null; }
  },
  set(key, value) {
    try { window.localStorage.setItem(key, value); } catch (error) { console.warn('Could not save the setting.', error); }
  },
};

const loading = new LoadingScreen(document.getElementById('loading'));
const hint = document.getElementById('hint');
const panelRoot = document.getElementById('panel');
let sceneManager = null;
let animation = null;
let selection = null;
let onKeyDown = null;
let onHashChange = null;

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
  const starfield = new Starfield({ count: 2500 });
  const solarSystem = new SolarSystem();
  loading.setStatus('Loading Earth imagery');
  sceneManager.add(starfield.points, solarSystem.group);

  const { selectables } = solarSystem;
  const itemByKey = new Map([...selectables, ...solarSystem.moonSelectables].map((item) => [item.info.key, item]));
  const initial = parseState(window.location.hash);
  const toast = new Toast(document.getElementById('toast'));
  let selected = null;
  let panelShown = false;
  let pickables = selectables;
  let layers = null;
  let settings = null;
  let quality = store.get('sse.quality');
  if (!(quality in QUALITY)) quality = isTouchDevice ? 'medium' : 'high';
  const pad = (n) => String(n).padStart(2, '0');

  // Keep the address bar in step with what is on screen, so copying it shares the current view.
  const currentState = () => ({ date: solarSystem.date, body: selected?.info.key ?? null, layers: layers.state });
  const syncUrl = () => {
    try { window.history.replaceState(null, '', buildLink(currentState())); } catch (error) { console.warn('Could not update the address bar.', error); }
  };

  const simulation = new SimulationControls(document.getElementById('sim'), {
    onDateChange: (date) => { solarSystem.setDate(date); syncUrl(); },
    onNow: () => { solarSystem.setDate(new Date()); syncUrl(); },
  });

  // The belt isn't a clickable body, so its name tag is a plain extra label on the ring.
  const beltLabel = { name: 'Asteroid belt', position: new Vector3(0, 0, 36), priority: 9, visible: true };
  const trojanLabel = { name: 'Jupiter Trojans', position: new Vector3(), priority: 10, visible: true };
  const kuiperLabel = { name: 'Kuiper belt', position: new Vector3(-98, 0, 0), priority: 9, visible: true };
  const overlay = new SceneOverlay(document.getElementById('overlay'), [...selectables, ...solarSystem.moonSelectables], [beltLabel, trojanLabel, kuiperLabel]);

  const layersRoot = document.getElementById('layers');
  layers = new LayerToggles(layersRoot, [
    { key: 'orbits', label: 'Orbits', shortcut: 'o', on: true },
    { key: 'labels', label: 'Labels', shortcut: 'l', on: true },
    { key: 'trails', label: 'Trails', shortcut: 't', on: false },
    { key: 'asteroids', label: 'Asteroids', shortcut: 'a', on: true },
    { key: 'kuiper', label: 'Kuiper', shortcut: 'k', on: true },
    { key: 'minor', label: 'Dwarfs & comets', shortcut: 'd', on: true },
    { key: 'probes', label: 'Probes', shortcut: 'p', on: true },
  ], (key, value) => {
    if (key === 'orbits') solarSystem.setOrbitsVisible(value);
    else if (key === 'labels') overlay.setLabelsVisible(value);
    else if (key === 'asteroids') { solarSystem.setAsteroidsVisible(value); beltLabel.visible = value; trojanLabel.visible = value; }
    else if (key === 'kuiper') { solarSystem.setKuiperVisible(value); kuiperLabel.visible = value; }
    else if (key === 'minor') solarSystem.setMinorVisible(value);
    else if (key === 'probes') solarSystem.setProbesVisible(value);
    else solarSystem.setTrailsVisible(value);
    syncUrl();
  });
  const settingsButton = document.createElement('button');
  settingsButton.type = 'button';
  settingsButton.className = 'layers__action';
  settingsButton.textContent = 'Settings';
  settingsButton.title = 'Quality, frame rate and share link (S)';
  settingsButton.addEventListener('click', () => settings.open());
  layersRoot.append(settingsButton);

  const fps = new FpsMeter(document.getElementById('fps'), (value) => onFpsSample(value));
  let warmUp = 4;
  let slowSeconds = 0;
  let suggested = false;
  function onFpsSample(value) {
    if (warmUp > 0) { warmUp -= 0.5; return; }
    slowSeconds = value < 24 ? slowSeconds + 0.5 : 0;
    if (slowSeconds >= 8 && !suggested && quality !== 'low') {
      suggested = true;
      toast.show('Running slowly. Lower the quality?', { label: 'Switch to Low', onClick: () => applyQuality('low') }, 10000);
    }
  }

  function applyQuality(level, { persist = true } = {}) {
    quality = level;
    const setting = QUALITY[level];
    sceneManager.setMaxPixelRatio(setting.pixelRatio);
    solarSystem.smallBodies.setDensity(setting.density);
    starfield.setFraction(setting.stars);
    settings?.setQuality(level);
    if (persist) store.set('sse.quality', level);
  }

  settings = new SettingsDialog({
    qualities: QUALITY,
    quality,
    onQuality: (level) => applyQuality(level),
    showFps: store.get('sse.fps') === '1',
    onFps: (visible) => { fps.setVisible(visible); store.set('sse.fps', visible ? '1' : '0'); },
    getLink: () => buildLink(currentState()),
    onCopied: (copied) => toast.show(copied ? 'Link copied' : 'Press Ctrl+C to copy the selected link'),
  });
  fps.setVisible(store.get('sse.fps') === '1');
  applyQuality(quality, { persist: false });

  const dock = new TargetDock(document.getElementById('dock'), selectables, (item) => select(item), () => tour.start());
  const panel = new InfoPanel(panelRoot, { onClose: () => select(null), onStep: (direction) => step(direction), onPick: (item) => select(item) });

  function describe(item) {
    if (item.parent) {
      const planet = item.parent;
      return { indexLabel: `${planet.info.name} · moon ${planet.moons.indexOf(item) + 1}/${planet.moons.length}`, relatedLabel: `${planet.info.name} system`, related: [planet, ...planet.moons] };
    }
    return { indexLabel: `${pad(selectables.indexOf(item) + 1)} / ${pad(selectables.length)}`, relatedLabel: 'Moons', related: item.moons };
  }

  function select(item, { showPanel = true } = {}) {
    const wantPanel = showPanel && Boolean(item);
    if (item === selected && wantPanel === panelShown) return;
    selected = item;
    panelShown = wantPanel;
    const planet = item ? (item.parent || item) : null;
    dock.setSelected(planet);
    overlay.setSelected(item);
    solarSystem.showMoonOrbits(planet);
    // Moons can only be clicked while their planet's system is in focus.
    pickables = planet && planet.moons.length ? selectables.concat(planet.moons) : selectables;
    document.body.classList.toggle('has-panel', wantPanel);
    if (!item) {
      cameraManager.release();
      cameraManager.setScreenOffset(0, 0);
      panel.hide();
      syncUrl();
      return;
    }
    hint.classList.add('is-hidden');
    cameraManager.focusOn(item.object, item.radius, item.viewDistance);
    if (wantPanel) {
      panel.show(item, describe(item));
      // Keep the body clear of the panel: sideways on desktop, upwards on a bottom sheet.
      const bounds = panel.bounds;
      const sideLayout = window.innerWidth > 760;
      cameraManager.setScreenOffset(sideLayout ? bounds.width / 2 + 10 : 0, sideLayout ? 0 : bounds.height / 2);
    } else {
      panel.hide();
    }
    syncUrl();
  }

  function step(direction) {
    const list = selected?.parent ? selected.parent.moons : selectables;
    const index = selected ? list.indexOf(selected) : 0;
    select(list[(index + direction + list.length) % list.length]);
  }

  // Guided tour: each stop flies to a body, to a region of space, or back to the overview.
  function enterStop(stop) {
    if (stop.key) {
      select(itemByKey.get(stop.key), { showPanel: false });
    } else if (stop.anchor) {
      select(null);
      cameraManager.focusOn(solarSystem.anchors[stop.anchor], stop.radius);
    } else {
      select(null);
      cameraManager.release();
    }
    // On a phone the caption sits at the bottom, so lift the picture above it.
    cameraManager.setScreenOffset(0, window.innerWidth <= 760 ? tour.bounds.height / 2 : 0);
  }
  function exitTour() {
    select(null);
    cameraManager.release();
    cameraManager.setScreenOffset(0, 0);
  }
  const tour = new TourGuide({ root: document.getElementById('tour'), stops: TOUR_STOPS, onEnter: enterStop, onExit: exitTour });

  selection = new SelectionSystem({
    domElement: sceneManager.renderer.domElement,
    camera: cameraManager.camera,
    getCandidates: () => pickables,
    onSelect: (item) => {
      if (tour.active) tour.stop();
      if (item || selected) select(item);
    },
  });

  // One list drives both the keyboard handler and the Controls window.
  const inView = () => Boolean(selected) || tour.active;
  const bindings = [
    { group: 'Time', display: ['Space'], keys: [' '], description: 'Pause or resume time', action: () => simulation.togglePause(), ignoreOnButton: true },
    { group: 'Time', display: ['R'], keys: ['r', 'R'], description: 'Reverse time', action: () => simulation.toggleReverse() },
    { group: 'Time', display: [','], keys: [','], description: 'Slower', action: () => simulation.slower() },
    { group: 'Time', display: ['.'], keys: ['.'], description: 'Faster', action: () => simulation.faster() },
    { group: 'Time', display: ['N'], keys: ['n', 'N'], description: 'Jump to today', action: () => { solarSystem.setDate(new Date()); syncUrl(); } },
    { group: 'Layers', display: ['O'], keys: ['o', 'O'], description: 'Show or hide orbits', action: () => layers.toggle('orbits') },
    { group: 'Layers', display: ['L'], keys: ['l', 'L'], description: 'Show or hide labels', action: () => layers.toggle('labels') },
    { group: 'Layers', display: ['T'], keys: ['t', 'T'], description: 'Show or hide planet trails', action: () => layers.toggle('trails') },
    { group: 'Layers', display: ['A'], keys: ['a', 'A'], description: 'Show or hide asteroids', action: () => layers.toggle('asteroids') },
    { group: 'Layers', display: ['K'], keys: ['k', 'K'], description: 'Show or hide the Kuiper belt', action: () => layers.toggle('kuiper') },
    { group: 'Layers', display: ['D'], keys: ['d', 'D'], description: 'Show or hide dwarf planets and comets', action: () => layers.toggle('minor') },
    { group: 'Layers', display: ['P'], keys: ['p', 'P'], description: 'Show or hide spacecraft and their paths', action: () => layers.toggle('probes') },
    { group: 'Bodies', display: ['←', '→'], keys: ['ArrowLeft', 'ArrowRight'], description: 'Previous or next body or tour stop', when: inView,
      action: (event) => { const forward = event.key === 'ArrowRight'; if (tour.active) { if (forward) tour.next(); else tour.previous(); } else step(forward ? 1 : -1); } },
    { group: 'Bodies', display: ['Esc'], keys: ['Escape'], description: 'Close the panel or tour and return to the overview', when: inView, action: () => (tour.active ? tour.stop() : select(null)) },
    { group: 'Tour and settings', display: ['G'], keys: ['g', 'G'], description: 'Start or stop the guided tour', action: () => (tour.active ? tour.stop() : tour.start()) },
    { group: 'Tour and settings', display: ['S'], keys: ['s', 'S'], description: 'Open settings and the share link', action: () => settings.open() },
    { group: 'Tour and settings', display: ['?', 'H'], keys: ['?', 'h', 'H'], description: 'Open this window', action: () => help.open() },
  ];
  const tips = [
    { group: 'Mouse and touch', display: ['Drag'], description: 'Rotate the view' },
    { group: 'Mouse and touch', display: ['Scroll', 'Pinch'], description: 'Zoom in and out' },
    { group: 'Mouse and touch', display: ['Click', 'Tap'], description: 'Select a planet, moon, comet or the Sun' },
    { group: 'Mouse and touch', display: ['Names'], description: 'The row of names at the bottom selects a body too' },
    { group: 'Mouse and touch', display: ['Empty space'], description: 'Click or tap it to return to the overview' },
  ];
  const help = new HelpDialog({ bindings, tips, mount: document.getElementById('sim') });

  onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || help.isOpen || settings.isOpen) return;
    const binding = bindings.find((candidate) => candidate.keys.includes(event.key));
    if (!binding || (binding.when && !binding.when())) return;
    const onButton = event.target instanceof HTMLElement && event.target.closest('button');
    if (binding.ignoreOnButton && onButton) return; // Space on a focused button should press that button
    if (event.key === ' ') event.preventDefault();
    binding.action(event);
  };
  window.addEventListener('keydown', onKeyDown);

  // Apply what a shared link asks for, now and whenever a new link is pasted into the address bar.
  function applyState(state) {
    for (const key of Object.keys(DEFAULT_LAYERS)) layers.set(key, state.layers[key] ?? DEFAULT_LAYERS[key]);
    if (state.date) solarSystem.setDate(state.date);
  }
  applyState(initial);
  onHashChange = () => {
    const state = parseState(window.location.hash);
    applyState(state);
    if (tour.active) tour.stop();
    select(state.body && itemByKey.has(state.body) ? itemByKey.get(state.body) : null);
  };
  window.addEventListener('hashchange', onHashChange);

  animation = new AnimationSystem();
  animation.onError = (error) => {
    console.error(error);
    showFailure('Something went wrong', 'The 3D scene stopped unexpectedly. Reload to try again.');
  };
  animation.add((delta, elapsed) => {
    fps.update(delta);
    tour.update(delta);
    solarSystem.timeScale = simulation.timeScale;
    solarSystem.update(delta, elapsed);
    solarSystem.lagrangePoint(1, trojanLabel.position);
    solarSystem.updateView(cameraManager.camera, container.clientHeight, sceneManager.renderer.instance.getPixelRatio());
    simulation.setClock(solarSystem.date);
    const planet = selected ? (selected.parent || selected) : null;
    const distance = planet?.getDistanceAU?.();
    panel.setLive(planet?.getLiveText?.() ?? (distance === undefined ? null : `${distance.toFixed(3)} AU`));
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
  solarSystem.ready.then(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => loading.hide()));
    if (initial.body && itemByKey.has(initial.body)) select(itemByKey.get(initial.body));
  });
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
    if (onHashChange) window.removeEventListener('hashchange', onHashChange);
    sceneManager?.dispose();
  });
}
