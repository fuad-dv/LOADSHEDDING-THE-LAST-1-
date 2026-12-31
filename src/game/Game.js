// Owns the renderer, the main loop and the game state, and connects the modules.
import * as THREE from 'three';
import { MAX_DELTA, MAX_PIXEL_RATIO } from './config.js';
import { Bedroom } from './world/Bedroom.js';
import { Mosquitoes } from './world/Mosquitoes.js';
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
import { LockDialog } from '../ui/LockDialog.js';
import { CloseUpDialog } from '../ui/CloseUpDialog.js';
import { CLOSE_UPS, LOCKS, OBJECT_NAMES } from '../data/puzzles.js';
import { gameState, onBatteryChange, onFlagChange, onItemsChange, resetGameState } from '../systems/gameState.js';
import { PuzzleSystem } from '../systems/puzzleSystem.js';
import { Sound } from '../systems/sound.js';

export const State = Object.freeze({ MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', DIALOG: 'dialog' });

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
    this.mosquitoes = new Mosquitoes();
    this.sound = new Sound();
    this.scene.add(this.bedroom.object, this.player.object, this.mosquitoes.object);

    this.view = new ThirdPersonCamera();
    this.occlusion = new OcclusionSystem(this.bedroom.fadeables);
    this.collision = new CollisionSystem(this.bedroom.colliders);
    this.input = new InputSystem(canvas, {
      onAction: (action) => this.#onAction(action),
      onCaptureChange: (captured) => this.#onMouseCapture(captured),
    });

    this.menu = new MainMenu(uiRoot, { onStart: () => this.play() });
    this.hud = new HUD(uiRoot, { onPause: () => this.pause(), onSelectItem: (id) => this.puzzles.tapHeldItem(id), onStick: (x, y) => this.input.setStick(x, y) });
    this.pauseMenu = new PauseMenu(uiRoot, {
      onResume: () => this.resume(),
      onRestart: () => this.play(),
      onQuit: () => this.quitToMenu(),
    });

    this.dialog = null; // the open window, if any
    this.lockDialog = new LockDialog(uiRoot, {
      onCode: (id, code) => this.puzzles.tryCode(id, code),
      onClose: () => this.#closeDialog(),
    });
    this.closeUpDialog = new CloseUpDialog(uiRoot, { onClose: () => this.#closeDialog() });
    this.puzzles = new PuzzleSystem({
      showMessage: (message) => this.hud.showMessage(message),
      openLock: (id) => this.#openDialog(this.lockDialog, id, LOCKS[id]),
      openCloseUp: (id) => this.#openDialog(this.closeUpDialog, CLOSE_UPS[id], this.bedroom.pictures[id]),
      isMessageVisible: () => this.hud.isMessageVisible,
      playSound: (name) => this.sound.play(name),
    });

    this.interaction = new InteractionSystem((item) => this.hud.setPrompt(item));
    this.#registerInteractables();

    // Picked-up items leave the room; a restart brings them back.
    this.stopItemSync = onItemsChange(() => this.bedroom.setCollected(gameState.items));
    this.stopFlagSync = onFlagChange(() => this.#showProgress());
    this.stopBatterySync = onBatteryChange((percent) => this.hud.showBattery(percent));

    this.picker = new PointerPicker(canvas, this.view.camera, this.bedroom.object, {
      onHover: (id) => id && console.log(`[hover] ${id}: ${OBJECT_NAMES[id]}`),
      onTap: (id) => this.#use(id),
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
    this.mosquitoes.setActive(false, true);
    this.puzzles.reset();
    this.fanSwitchOn = true;
    this.hud.reset();
    this.#showProgress();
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
    this.sound.pause();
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
    this.mosquitoes.setActive(false, true);
    this.sound.pause();
    this.menu.show();
    this.#runLoop(true);
  }

  dispose() {
    this.#runLoop(false);
    this.listeners.abort();
    this.stopItemSync();
    this.stopFlagSync();
    this.stopBatterySync();
    this.input.dispose();
    this.picker.dispose();
    this.menu.dispose();
    this.pauseMenu.dispose();
    this.lockDialog.dispose();
    this.closeUpDialog.dispose();
    this.hud.dispose();
    this.player.dispose();
    this.mosquitoes.dispose();
    this.sound.dispose();
    this.bedroom.dispose();
    this.renderer.dispose();
  }

  #enterPlaying() {
    this.state = State.PLAYING;
    this.sound.start();
    this.pauseMenu.hide();
    this.hud.setPaused(false);
    this.input.setEnabled(true);
    this.picker.setEnabled(true);
    this.hud.setMouseCaptured(this.input.mouseCaptured);
    this.input.captureMouse();
    this.#runLoop(true);
  }

  #showProgress() {
    const { flags } = gameState;
    this.bedroom.showProgress(flags);
    this.mosquitoes.setActive(flags.mosquitoesActive && !flags.coilLit);
    this.hud.showProgress(gameState);
    this.hud.showBattery(gameState.battery);
  }

  /** Opens a window over the game. The room keeps running behind it, but takes no input. */
  #openDialog(dialog, ...content) {
    this.state = State.DIALOG;
    this.dialog = dialog;
    this.input.setEnabled(false);
    this.picker.setEnabled(false);
    this.input.releaseMouse();
    dialog.open(...content);
  }

  #closeDialog() {
    if (this.state !== State.DIALOG) return;
    this.dialog.hide();
    this.dialog = null;
    this.#enterPlaying();
  }

  /** Tapping an object and pressing E next to it both end up here. */
  #use(id) {
    if (!this.puzzles.use(id)) this.actions[id]?.();
  }

  #registerInteractables() {
    const { anchors, fanSwitch } = this.bedroom;

    // Objects that do something of their own when no puzzle rule applies.
    this.actions = {
      'fan-switch': () => {
        this.fanSwitchOn = !this.fanSwitchOn;
        fanSwitch.setOn(this.fanSwitchOn);
        this.hud.showMessage({ title: 'কারেন্ট নাই!', detail: `Switch ${this.fanSwitchOn ? 'on' : 'off'}. The fan does not care.` });
      },
    };

    // Where the E key works. Tapping works on every interactive object, from any distance.
    const reachable = [
      ['phone', anchors.phone, 1.1],
      ['desk-books', anchors.books, 1.1],
      ['power-bank', anchors.backpack, 0.9], // before the backpack: same place, first one wins
      ['backpack', anchors.backpack, 0.9],
      ['window', anchors.window, 1.2],
      ['screwdriver', anchors.screwdriver, 1.3],
      ['mosquito-coil', anchors.coil, 1.3],
      ['candle', anchors.candle, 0.85],
      ['fan-switch', anchors.fanSwitch, 0.8],
      ['desk-drawer', anchors.drawer, 0.8],
      ['exam-routine', anchors.examRoutine, 0.9],
    ];
    for (const [id, position, radius] of reachable) {
      this.interaction.add({ id, name: OBJECT_NAMES[id], position, radius, onInteract: () => this.#use(id), isActive: () => this.puzzles.isUseful(id) });
    }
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
      else if (this.state === State.DIALOG) this.#closeDialog();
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
    // The browser captures with a delay; a window may have opened since the click.
    if (captured && this.state !== State.PLAYING) this.input.releaseMouse();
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
    this.mosquitoes.update(delta, this.elapsed, this.player.position);
    this.sound.setBuzz(this.mosquitoes.amount);
    this.view.update(delta, this.player, this.moveInput.lengthSq() > 0, this.state === State.MENU);
    this.occlusion.update(delta, this.view.camera.position, this.player.position);

    if (playing) {
      this.puzzles.update(delta);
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
