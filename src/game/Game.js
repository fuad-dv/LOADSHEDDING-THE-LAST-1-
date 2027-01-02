// Owns the renderer, the main loop and the game state, and connects the modules.
import * as THREE from 'three';
import { MAX_DELTA, MIN_FRAME_MS, SHADOW_MS, SLOW_SHADOW_MS } from './config.js';
import { chooseQuality } from './quality.js';
import { Bedroom } from './world/Bedroom.js';
import { Mosquitoes } from './world/Mosquitoes.js';
import { Player } from './entities/Player.js';
import { AdaptiveResolution } from './systems/AdaptiveResolution.js';
import { CollisionSystem } from './systems/CollisionSystem.js';
import { InputSystem } from './systems/InputSystem.js';
import { Highlighter } from './systems/Highlighter.js';
import { OcclusionSystem } from './systems/OcclusionSystem.js';
import { PointerPicker } from './systems/PointerPicker.js';
import { TargetSystem } from './systems/TargetSystem.js';
import { ThirdPersonCamera } from './systems/ThirdPersonCamera.js';
import { MainMenu } from '../ui/MainMenu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { HUD } from '../ui/HUD.js';
import { LockDialog } from '../ui/LockDialog.js';
import { CloseUpDialog } from '../ui/CloseUpDialog.js';
import { ResultScreen } from '../ui/ResultScreen.js';
import { PUZZLE_FLAGS } from '../data/ending.js';
import { CLOSE_UPS, ITEMS, LOCKS, OBJECT_NAMES, TOO_FAR } from '../data/puzzles.js';
import { gameState, getFlag, onBatteryChange, onFlagChange, onItemsChange, resetGameState, selectItem, setFlag } from '../systems/gameState.js';
import { PuzzleSystem } from '../systems/puzzleSystem.js';
import { HintSystem } from '../systems/hintSystem.js';
import { EndingSequence } from '../systems/endingSequence.js';
import { Sound } from '../systems/sound.js';

export const State = Object.freeze({ MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', DIALOG: 'dialog', RESULT: 'result' });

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
    this.listeners = new AbortController();

    const quality = chooseQuality();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // see #updateShadows
    this.shadowsUntil = 2;
    this.lastShadow = 0;
    this.shadowMs = SHADOW_MS;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0a1226');

    this.resolution = new AdaptiveResolution(
      { start: Math.min(window.devicePixelRatio, quality.pixelRatio), min: quality.minPixelRatio },
      () => this.#resize(),
      () => (this.shadowMs = SLOW_SHADOW_MS),
    );
    this.bedroom = new Bedroom(quality);
    this.player = new Player();
    this.mosquitoes = new Mosquitoes();
    this.sound = new Sound();
    this.scene.add(this.bedroom.object, this.player.object, this.mosquitoes.object);

    this.view = new ThirdPersonCamera();
    this.occlusion = new OcclusionSystem(this.bedroom.fadeables);
    this.collision = new CollisionSystem(this.bedroom.colliders);
    this.input = new InputSystem(canvas, {
      onAction: (action) => this.#onAction(action),
      onNumber: (number) => this.#selectSlot(number),
      onCaptureChange: (captured) => this.#onMouseCapture(captured),
      onStick: (stick) => this.hud.showStick(stick),
    });

    this.menu = new MainMenu(uiRoot, { onStart: () => this.play() });
    this.hud = new HUD(uiRoot, {
      onPause: () => this.pause(),
      onSelectItem: (id) => this.#selectItem(id),
      onUse: () => this.#useTarget(), // the same as the E key
    });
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
      openCloseUp: (id) => {
        const { title, describe } = CLOSE_UPS[id];
        this.#openDialog(this.closeUpDialog, { title, description: describe(gameState.codes) }, this.bedroom.pictures[id]);
      },
      isMessageVisible: () => this.hud.isMessageVisible,
      playSound: (name) => this.sound.play(name),
    });

    this.hints = new HintSystem({
      show: (hint) => this.hud.showHint(hint),
      isMessageVisible: () => this.hud.isMessageVisible,
    });

    this.resultScreen = new ResultScreen(uiRoot, { onPlayAgain: () => this.play() });
    this.ending = new EndingSequence({
      onStart: () => this.#startEnding(),
      onStep: (step) => this.#playEndingStep(step),
    });

    this.highlighter = new Highlighter();
    this.targets = new TargetSystem(this.view.camera, this.bedroom.object, {
      isUseful: (id) => this.puzzles.isUseful(id),
      onChange: (target) => {
        this.highlighter.show(target?.object ?? null);
        this.hud.setTarget(target && (ITEMS[target.id]?.roomName ?? OBJECT_NAMES[target.id]));
      },
    });
    this.#registerActions();

    // Picked-up items leave the room; a restart brings them back.
    this.stopItemSync = onItemsChange(() => this.bedroom.setCollected(gameState.items));
    this.stopFlagSync = onFlagChange(() => this.#showProgress());
    this.stopBatterySync = onBatteryChange((percent) => this.hud.showBattery(percent));

    this.picker = new PointerPicker(canvas, this.view.camera, this.bedroom.object, {
      onTap: (id) => this.#tap(id),
      onAimedClick: () => this.#useTarget(),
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
    this.resultScreen.hide();
    this.ending.reset();
    resetGameState();
    this.bedroom.showCodes(gameState.codes);
    this.player.reset();
    this.view.snapBehind(this.player);
    this.bedroom.reset();
    this.mosquitoes.setActive(false, true);
    this.puzzles.reset();
    this.hints.reset();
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
    this.hints.hide();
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
    this.ending.reset();
    this.input.setEnabled(false);
    this.picker.setEnabled(false);
    this.targets.clear();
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
    this.highlighter.dispose();
    this.menu.dispose();
    this.pauseMenu.dispose();
    this.lockDialog.dispose();
    this.closeUpDialog.dispose();
    this.resultScreen.dispose();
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
    this.picker.setEnabled(!this.ending.running);
    this.hud.setMouseCaptured(this.input.mouseCaptured);
    this.input.captureMouse();
    this.#runLoop(true);
  }

  #showProgress() {
    const { flags } = gameState;
    this.shadowsUntil = this.elapsed + 2.5; // something is about to move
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
    this.targets.clear();
    this.hints.hide();
    dialog.open(...content);
  }

  #closeDialog() {
    if (this.state !== State.DIALOG) return;
    this.dialog.hide();
    this.dialog = null;
    this.#enterPlaying();
  }

  /** The player can still walk and look around, but the puzzles are over. */
  #startEnding() {
    this.picker.setEnabled(false);
    this.targets.clear();
    this.hints.hide();
    this.hud.hideCrosshair(); // nothing left to aim at
    selectItem(null);
  }

  #playEndingStep(step) {
    if (step.action === 'bubble') this.hud.showBubble(step);
    if (step.action === 'message') this.hud.showMessage(step);
    if (step.action === 'subtitle') this.hud.showSubtitle(step);
    if (step.action === 'power') {
      this.hud.hideBubble();
      this.sound.play('switch');
      setFlag('powerBack'); // light, fan and the label at the top follow the flag
    }
    if (step.action === 'result') this.#showResult();
  }

  #showResult() {
    this.state = State.RESULT;
    this.input.setEnabled(false);
    this.input.releaseMouse();
    this.hud.hide();
    this.resultScreen.open({
      battery: gameState.battery,
      done: PUZZLE_FLAGS.filter(getFlag).length,
      total: PUZZLE_FLAGS.length,
    });
  }

  /** E, the round button and a click with a captured mouse. */
  #useTarget() {
    if (this.#canAct && this.targets.current) this.#use(this.targets.current.id);
  }

  /** A finger or a free cursor pressed this exact object. */
  #tap(id) {
    if (this.targets.isInReach(id, this.player.position)) this.#use(id);
    else this.hud.showMessage(TOO_FAR);
  }

  /** Every way of using an object ends up here. */
  #use(id) {
    if (!this.puzzles.use(id)) this.actions[id]?.();
    // Look again at once: the object may be gone now, such as an item that was picked up.
    if (this.#canAct) this.targets.update(this.player.position, true);
  }

  /** `number` counts the slots of the inventory bar from 1. */
  #selectSlot(number) {
    const id = gameState.items[number - 1];
    if (id && this.#canAct) this.#selectItem(id);
  }

  #selectItem(id) {
    if (!this.ending.running) this.puzzles.tapHeldItem(id);
  }

  /** During the ending the player can only walk and look. */
  get #canAct() {
    return this.state === State.PLAYING && !this.ending.running;
  }

  #registerActions() {
    const { fanSwitch } = this.bedroom;

    // Objects that do something of their own when no puzzle rule applies.
    this.actions = {
      'fan-switch': () => {
        this.fanSwitchOn = !this.fanSwitchOn;
        fanSwitch.setOn(this.fanSwitchOn);
        this.hud.showMessage({ title: 'কারেন্ট নাই!', detail: `Switch ${this.fanSwitchOn ? 'on' : 'off'}. The fan does not care.` });
      },
    };
  }

  #onAction(action) {
    if (action === 'interact') this.#useTarget();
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
    this.resolution.restart();
    this.renderer.setAnimationLoop(running ? (now) => this.#frame(now) : null);
  }

  #frame(now) {
    if (now - this.lastFrame < MIN_FRAME_MS) return;
    this.resolution.update((now - this.lastFrame) / 1000);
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
      this.ending.update(delta);
    }
    if (this.#canAct) {
      this.targets.update(this.player.position);
      this.hints.update(delta);
    }
    this.#updateShadows(now);
    this.#render();
  }

  // Redrawing shadows was two thirds of all draw calls, and mostly nothing had moved.
  #updateShadows(now) {
    if (this.player.velocity.lengthSq() > 0.0001) this.shadowsUntil = Math.max(this.shadowsUntil, this.elapsed + 0.2);
    if (this.elapsed > this.shadowsUntil || now - this.lastShadow < this.shadowMs) return;
    this.lastShadow = now;
    this.renderer.shadowMap.needsUpdate = true; // three.js resets this after one frame
  }

  #render() {
    this.renderer.render(this.scene, this.view.camera);
  }

  #resize() {
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);
    this.renderer.setPixelRatio(this.resolution.ratio);
    this.renderer.setSize(width, height);
    this.view.resize(width, height);
    if (this.state === State.PAUSED) this.#render(); // the loop is stopped, so redraw once
  }
}
