// The last screen: score title, a joke, the numbers, "Play again", "Share" and the feedback form.
import { RESULT_TEXT, SCORE_TITLES, SHARE } from '../data/ending.js';
import { CREDITS, FEEDBACK } from '../data/links.js';
import { createComingSoon } from './ComingSoon.js';
import { createCreditsPanel } from './CreditsPanel.js';
import { Dialog } from './Dialog.js';
import { fill, openInNewTab } from './dom.js';
import { share } from './share.js';

const SPEECH_BUBBLE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12h-9l-5 4v-4H4z"/><path stroke-linecap="round" d="M8 8.5h8M8 11.8h5"/></svg>';

export class ResultScreen extends Dialog {
  constructor(root, { onPlayAgain }) {
    super(root, `
      <h2 class="result__title"><span lang="bn" data-title></span><span class="result__english" data-english></span></h2>
      <p class="result__joke"><strong lang="bn" data-joke-bn></strong><span data-joke-en></span></p>
      <dl class="result__numbers">
        <div><dt data-battery-label></dt><dd data-battery></dd></div>
        <div><dt data-puzzles-label></dt><dd data-puzzles></dd></div>
      </dl>
      <button type="button" class="button button--primary" data-close></button>
      <button type="button" class="button" data-share></button>
      <a class="button result__feedback" data-feedback>${SPEECH_BUBBLE}<span data-feedback-text></span><span class="visually-hidden" data-feedback-tab></span></a>
      <p class="result__status" data-status role="status"></p>
    `, { onClose: onPlayAgain });
    this.element.classList.add('result');
    this.element.append(createComingSoon(), createCreditsPanel(CREDITS.follow));
    this.find('battery-label').textContent = RESULT_TEXT.battery;
    this.find('puzzles-label').textContent = RESULT_TEXT.puzzles;
    this.find('close').textContent = RESULT_TEXT.playAgain;
    this.find('share').textContent = RESULT_TEXT.share;
    fill(this.find('feedback-text'), FEEDBACK);
    this.find('feedback-tab').textContent = CREDITS.newTab;
    openInNewTab(this.find('feedback'), FEEDBACK.url);
    this.find('share').addEventListener('click', () => this.#share());
  }

  open({ battery, done, total }) {
    this.battery = Math.floor(battery);
    this.score = SCORE_TITLES.find((entry) => this.battery >= entry.battery);
    const { title, english, joke } = this.score;
    this.find('title').textContent = title;
    this.find('english').textContent = english;
    this.find('joke-bn').textContent = joke.title;
    this.find('joke-en').textContent = joke.detail;
    this.find('battery').textContent = `${this.battery}%`;
    this.find('puzzles').textContent = `${done}/${total}`;
    this.find('status').textContent = '';
    this.show();
    this.element.scrollTop = 0;
  }

  async #share() {
    const url = window.location.origin + window.location.pathname;
    const text = SHARE.text.replace('{title}', this.score.title).replace('{battery}', this.battery);
    const result = await share({ title: SHARE.title, text, url }, this.element);
    const status = { copied: RESULT_TEXT.copied, failed: `${RESULT_TEXT.copyFailed} ${url}` };
    this.find('status').textContent = status[result] ?? '';
  }
}
