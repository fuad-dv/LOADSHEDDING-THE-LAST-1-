// Owns the renderer, the main loop and the game state, and connects the modules.
import * as THREE from 'three';
import { MAX_DELTA, MAX_PIXEL_RATIO } from './config.js';
import { Bedroom } from './world/Bedroom.js';
import { Player } from './entities/Player.js';
import { CollisionSystem } from './systems/CollisionSystem.js';
import { InputSystem } from './systems/InputSystem.js';
import { InteractionSystem } from './systems/InteractionSystem.js';
import { OcclusionSystem } from './systems/OcclusionSystem.js';
import { PointerPicker } from './systems/PointerPicker.js';
import { ThirdPersonCamera } from './systems/ThirdPersonCamera.js';
import { MainMenu } from '../ui/MainMenu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { HUD } from '../ui/HUD.js';
import { OBJECT_NAMES } from '../data/puzzles.js';
import { gameState, onItemsChange, resetGameState } from '../systems/gameState.js';
import { pickUp, toggleSelected } from '../systems/inventory.js';

export const State = Object.freeze({ MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused' });

export class Game {
  constructor({ canvas, uiRoot }) {
    this.state = State.MENU;
    this.elapsed = 0;
    this.lastFrame = 0;
    this.lockLostAt = -Infinity;
    this.freeingCursor = false;
    this.lookInput = new THREE.Vector2();
    this.moveInput = new THREE.Vector2();
    this.moveDirection = new THREE.Vector3();
    this.screenPoint = new THREE.Vector3();
    this.listeners = new AbortController();

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0a1226');

    this.bedroom = new Bedroom();
    this.player = new Player();
    this.scene.add(this.bedroom.object, this.player.object);

    this.view = new ThirdPersonCamera();
    this.occlusion = new OcclusionSystem(this.bedroom.fadeables);
    this.collision = new CollisionSystem(this.bedroom.colliders);
    this.input = new InputSystem(canvas, {
      onAction: (action) => this.#onAction(action),
      onCaptureChange: (captured) => this.#onMouseCapture(captured),
    });

    this.menu = new MainMenu(uiRoot, { onStart: () => this.play() });
    this.hud = new HUD(uiRoot, { onPause: () => this.pause(), onSelectItem: toggleSelected });
    this.pauseMenu = new PauseMenu(uiRoot, {
      onResume: () => this.resume(),
      onRestart: () => this.play(),
      onQuit: () => this.quitToMenu(),
    });

    this.interaction = new InteractionSystem((item) => this.hud.setPrompt(item));
    this.#registerInteractables();

    // Picked-up items leave the room; a restart brings them back.
    this.stopItemSync = onItemsChange(() => this.bedroom.setCollected(gameState.items));

    // Tapping an item picks it up. Other objects only report for now; puzzles will hook in here.
    this.picker = new PointerPicker(canvas, this.view.camera, this.bedroom.object, {
      onHover: (id) => id && console.log(`[hover] ${id}: ${OBJECT_NAMES[id]}`),
      onTap: (id) => {
        console.log(`[tap] ${id}: ${OBJECT_NAMES[id]}`);
        pickUp(id);
      },
    });

    const { signal } = this.listeners;
    window.addEventListener('resize', () => this.#resize(), { signal });
    window.addEventListener('blur', () => this.pause(), { signal });
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(), { signal });
  }

  start() {
    this.#resize();
    this.view.snapBehind(this.player);
    this.occlusion.prewarm(this.renderer, this.scene, this.view.camera);
    this.menu.show();
    this.#runLoop(true);
  }

  /** Starts a fresh round from the main menu or from "Restart". */
  play() {
    resetGameState();
    this.player.reset();
    this.view.snapBehind(this.player);
    this.bedroom.reset();
    this.fanSwitchOn = true;
    this.hud.reset();
    this.menu.hide();
    this.hud.show();
    this.#enterPlaying();
  }

  pause() {
    if (this.state !== State.PLAYING) return;
    this.state = State.PAUSED;
    this.input.setEnabled(false);
    this.picker.setEnabled(false);
    this.input.releaseMouse();
    this.hud.setPaused(true);
    this.pauseMenu.show();
    this.#runLoop(false); // no GPU work while paused
  }

  resume() {
    if (this.state !== State.PAUSED) return;
    this.#enterPlaying();
  }

  quitToMenu() {
    this.state = State.MENU;
    this.input.setEnabled(false);
    this.picker.setEnabled(false);
    this.interaction.clear();
    this.pauseMenu.hide();
    this.hud.hide();
    this.player.reset();
    this.bedroom.reset();
    this.menu.show();
    this.#runLoop(true);
  }

  dispose() {
    this.#runLoop(false);
    this.listeners.abort();
    this.stopItemSync();
    this.input.dispose();
    this.picker.dispose();
    this.menu.dispose();
    this.pauseMenu.dispose();
    this.hud.dispose();
    this.player.dispose();
    this.bedroom.dispose();
    this.renderer.dispose();
  }

  #enterPlaying() {
    this.state = State.PLAYING;
    this.pauseMenu.hide();
    this.hud.setPaused(false);
    this.input.setEnabled(true);
    this.picker.setEnabled(true);
    this.hud.setMouseCaptured(this.input.mouseCaptured);
    this.input.captureMouse();
    this.#runLoop(true);
  }

  #registerInteractables() {
    const { anchors, candle, fanSwitch } = this.bedroom;

    this.interaction.add({
      id: 'phone',
      name: OBJECT_NAMES.phone,
      position: anchors.phone,
      radius: 0.95,
      onInteract: () => {
        this.hud.completeObjective();
        this.hud.showMessage({ title: 'Battery: 1%', detail: 'চার্জার আছে, কারেন্ট নাই। Charger, but no current.', kind: 'danger' });
      },
    });

    this.interaction.add({
      id: 'candle',
      name: OBJECT_NAMES.candle,
      position: anchors.candle,
      radius: 0.85,
      onInteract: () => {
        candle.setLit(!candle.lit);
        this.hud.showMessage(
          candle.lit
            ? { title: 'মোমবাতি জ্বলছে', detail: 'Candle lit. Romantic, minus the romance.' }
            : { title: 'মোমবাতি নিভে গেল', detail: 'Candle out. The mosquitoes approve.' },
        );
      },
    });

    this.interaction.add({
      id: 'fan-switch',
      name: OBJECT_NAMES['fan-switch'],
      position: anchors.fanSwitch,
      radius: 0.8,
      onInteract: () => {
        this.fanSwitchOn = !this.fanSwitchOn;
        fanSwitch.setOn(this.fanSwitchOn);
        this.hud.showMessage({ title: 'কারেন্ট নাই!', detail: `Switch ${this.fanSwitchOn ? 'on' : 'off'}. The fan does not care.` });
      },
    });
  }

  #onAction(action) {
    if (action === 'interact' && this.state === State.PLAYING) this.interaction.interact();
    if (action === 'cursor' && this.state === State.PLAYING) this.#toggleCursor();
    if (action === 'pause') {
      // Esc frees the mouse first, which already paused the game. Some browsers also
      // deliver the key press; without this check it would resume straight away.
      if (performance.now() - this.lockLostAt < 300) return;
      if (this.state === State.PLAYING) this.pause();
      else if (this.state === State.PAUSED) this.resume();
    }
  }

  // Q swaps between turning the camera and a normal cursor for the inventory bar.
  #toggleCursor() {
    if (this.input.mouseCaptured) {
      this.freeingCursor = true;
      this.input.releaseMouse();
    } else {
      this.input.captureMouse();
    }
  }

  #onMouseCapture(captured) {
    this.hud.setMouseCaptured(captured);
    // Losing the mouse normally means Esc, which pauses. Q is the exception.
    const onPurpose = this.freeingCursor;
    this.freeingCursor = false;
    if (!captured && !onPurpose && this.state === State.PLAYING) {
      this.lockLostAt = performance.now();
      this.pause();
    }
  }

  #runLoop(running) {
    this.lastFrame = performance.now();
    this.renderer.setAnimationLoop(running ? (now) => this.#frame(now) : null);
  }

  #frame(now) {
    const delta = Math.min(Math.max((now - this.lastFrame) / 1000, 0), MAX_DELTA);
    this.lastFrame = now;
    this.elapsed += delta;

    const playing = this.state === State.PLAYING;
    this.input.readMovement(this.moveInput); // zero unless playing
    this.view.rotate(this.input.readLook(this.lookInput), delta);
    this.view.toWorld(this.moveInput, this.moveDirection);
    this.player.update(delta, this.moveDirection, this.collision);
    this.bedroom.update(this.elapsed);
    this.view.update(delta, this.player, this.moveInput.lengthSq() > 0, !playing);
    this.occlusion.update(delta, this.view.camera.position, this.player.position);

    if (playing) {
      this.interaction.update(this.player.position);
      this.picker.update();
    }
    this.#render();
  }

  #render() {
    const { camera } = this.view;
    this.renderer.render(this.scene, camera);
    const { focused } = this.interaction;
    if (!focused) return;
    this.screenPoint.copy(focused.position).applyMatrix4(camera.matrixWorldInverse);
    if (this.screenPoint.z > -0.1) {
      this.hud.movePrompt(0.5, 1); // usable, but behind the camera: park the prompt low
      return;
    }
    this.screenPoint.applyMatrix4(camera.projectionMatrix);
    this.hud.movePrompt((this.screenPoint.x + 1) / 2, (1 - this.screenPoint.y) / 2);
  }

  #resize() {
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    this.renderer.setSize(width, height);
    this.view.resize(width, height);
    if (this.state === State.PAUSED) this.#render(); // the loop is stopped, so redraw once
  }
}
