/**
 * Transport for a film timeline: play/pause, scrubber, step buttons.
 * With prefers-reduced-motion the film never plays: every control jumps to the
 * final frame of a step, which is shown as a still image with its caption.
 */
import { gsap } from 'gsap';
import type { Chapter } from './timeline';

export interface PlayerOptions {
  host: HTMLElement;
  tl: gsap.core.Timeline;
  chapters: readonly Chapter[];
  render: () => void;
  reducedMotion: MediaQueryList;
}

/** Playback speeds offered; the timeline's timeScale, so every frame is still a function of time. */
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3] as const;
const SPEED_KEY = 'lgv-film-speed';

const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function createPlayer({ host, tl, chapters, render, reducedMotion }: PlayerOptions) {
  const starts = chapters.map(c => {
    const t = tl.labels[c.label];
    if (t === undefined) throw new Error(`timeline has no label "${c.label}"`);
    return t;
  });
  /** Final frame of each step: just before the next step begins. */
  const ends = starts.map((_, k) => (k + 1 < starts.length ? starts[k + 1] - 0.001 : tl.duration()));
  /** Still images (reduced motion), in film order: the final frame of each step, or the frames a step lists. */
  const stops: { k: number; time: number }[] = chapters.flatMap((c, k) => (c.stills ?? [null]).map(name => {
    if (name === null) return { k, time: ends[k] };
    const time = tl.labels[name];
    if (time === undefined) throw new Error(`timeline has no label "${name}"`);
    return { k, time };
  }));
  const firstStop = (k: number): number => stops.findIndex(s => s.k === k);
  /** The still image shown now: the last one at or before the playhead. */
  const currentStop = (): number => {
    const t = tl.time() + 1e-6;
    let n = 0;
    stops.forEach((s, i) => { if (s.time <= t) n = i; });
    return n;
  };

  host.innerHTML = `
    <div class="transport">
      <button type="button" class="btn icon" data-act="prev" title="Previous step (←)" aria-label="Previous step">&#x2039;</button>
      <button type="button" class="btn primary" data-act="play"></button>
      <button type="button" class="btn icon" data-act="next" title="Next step (→)" aria-label="Next step">&#x203A;</button>
      <input class="scrub" type="range" aria-label="Position in the film">
      <span class="time" aria-hidden="true"></span>
      <label class="speed" title="Playback speed (&lt; and &gt; keys)">
        <span class="speed-label">Speed</span>
        <select class="btn small" aria-label="Playback speed">
          ${SPEEDS.map(s => `<option value="${s}">${s}×</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="chapters" role="group" aria-label="Steps"></div>
    <p class="motion-note" hidden>
      <span class="motion-text"></span>
      <button type="button" class="btn small" data-act="motion"></button>
    </p>`;
  const q = <T extends Element>(sel: string): T => host.querySelector<T>(sel)!;
  const playBtn = q<HTMLButtonElement>('[data-act=play]');
  const prevBtn = q<HTMLButtonElement>('[data-act=prev]');
  const nextBtn = q<HTMLButtonElement>('[data-act=next]');
  const scrub = q<HTMLInputElement>('.scrub');
  const time = q<HTMLSpanElement>('.time');
  const chapterBox = q<HTMLDivElement>('.chapters');
  let groupRow: HTMLDivElement | null = null;
  let groupName = '';
  let numInGroup = 0;
  const chapterBtns = chapters.map((c, k) => {
    if (!groupRow || c.group !== groupName) {
      groupName = c.group;
      numInGroup = 0;
      groupRow = document.createElement('div');
      groupRow.className = 'chapter-group';
      const title = document.createElement('span');
      title.className = 'group-title';
      title.textContent = c.group;
      groupRow.appendChild(title);
      chapterBox.appendChild(groupRow);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter';
    b.innerHTML = `<span class="num">${++numInGroup}</span>${c.title}`;
    b.addEventListener('click', () => goTo(k));
    groupRow.appendChild(b);
    return b;
  });

  // The viewer can override the system's reduced-motion preference for this page (remembered per browser).
  const OVERRIDE_KEY = 'lgv-film-animate-anyway';
  let animateAnyway = false;
  try { animateAnyway = localStorage.getItem(OVERRIDE_KEY) === '1'; } catch { /* storage unavailable */ }
  const reduced = (): boolean => reducedMotion.matches && !animateAnyway;
  const motionNote = q<HTMLParagraphElement>('.motion-note');
  const motionText = q<HTMLSpanElement>('.motion-text');
  const motionBtn = q<HTMLButtonElement>('[data-act=motion]');
  motionBtn.addEventListener('click', () => {
    animateAnyway = !animateAnyway;
    try { localStorage.setItem(OVERRIDE_KEY, animateAnyway ? '1' : '0'); } catch { /* ignore */ }
    applyMotionMode();
    if (!reduced()) { tl.seek(starts[currentStep()]); tl.play(); }
  });
  const currentStep = (): number => {
    const t = tl.time() + 1e-6;
    let k = 0;
    starts.forEach((s, i) => { if (s <= t) k = i; });
    return k;
  };

  function goTo(k: number, autoplay = true): void {
    k = Math.max(0, Math.min(chapters.length - 1, k));
    if (reduced()) { tl.pause(); tl.seek(stops[firstStop(k)].time); }
    else { tl.seek(starts[k]); if (autoplay) tl.play(); }
  }
  function togglePlay(): void {
    if (reduced()) return;
    if (tl.paused() || !tl.isActive()) {
      if (tl.progress() >= 1) tl.restart(); else tl.play();
    } else tl.pause();
  }
  function step(delta: number): void {
    const k = currentStep();
    if (reduced()) {
      const n = Math.max(0, Math.min(stops.length - 1, currentStop() + delta));
      tl.pause(); tl.seek(stops[n].time);
      return;
    }
    // "previous" first rewinds the current step if we are well into it
    if (delta < 0 && tl.time() - starts[k] > 1) goTo(k, !tl.paused());
    else goTo(k + delta, !tl.paused() || delta > 0);
  }

  // playback speed, remembered per browser
  const speedBox = q<HTMLLabelElement>('.speed');
  const speedSel = q<HTMLSelectElement>('.speed select');
  const setSpeed = (s: number): void => {
    const v = SPEEDS.includes(s as (typeof SPEEDS)[number]) ? s : 1;
    tl.timeScale(v);
    speedSel.value = String(v);
    try { localStorage.setItem(SPEED_KEY, String(v)); } catch { /* storage unavailable */ }
  };
  let saved = 1;
  try { saved = Number(localStorage.getItem(SPEED_KEY) ?? 1); } catch { /* storage unavailable */ }
  setSpeed(saved);
  speedSel.addEventListener('change', () => setSpeed(Number(speedSel.value)));
  const nudgeSpeed = (delta: number): void => {
    const i = SPEEDS.indexOf(tl.timeScale() as (typeof SPEEDS)[number]);
    setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, (i < 0 ? 2 : i) + delta))]);
  };

  playBtn.addEventListener('click', togglePlay);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(+1));

  let scrubbing = false;
  scrub.addEventListener('pointerdown', () => { scrubbing = true; });
  window.addEventListener('pointerup', () => { scrubbing = false; });
  scrub.addEventListener('input', () => {
    tl.pause();
    const v = Number(scrub.value);
    if (reduced()) tl.seek(stops[Math.max(0, Math.min(stops.length - 1, v))].time);
    else tl.progress(v / 1000);
  });

  window.addEventListener('keydown', ev => {
    const tag = (document.activeElement?.tagName ?? '').toUpperCase();
    if (ev.code === 'Space' && !['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) { ev.preventDefault(); togglePlay(); }
    else if (ev.code === 'ArrowRight' && tag !== 'INPUT') { ev.preventDefault(); step(+1); }
    else if (ev.code === 'ArrowLeft' && tag !== 'INPUT') { ev.preventDefault(); step(-1); }
    else if (ev.key === '>' && tag !== 'INPUT') { ev.preventDefault(); nudgeSpeed(+1); }
    else if (ev.key === '<' && tag !== 'INPUT') { ev.preventDefault(); nudgeSpeed(-1); }
  });

  function applyMotionMode(): void {
    host.classList.toggle('reduced', reduced());
    motionNote.hidden = !reducedMotion.matches;
    motionText.textContent = animateAnyway
      ? 'Your system asks for reduced motion, but the film is playing as an animation.'
      : 'Your system asks for reduced motion, so each step is shown as a still image.';
    motionBtn.textContent = animateAnyway ? 'Show still images' : 'Play as animation';
    if (reduced()) {
      const k = currentStep();
      tl.pause();
      tl.seek(ends[k]);
      scrub.min = '0'; scrub.max = String(stops.length - 1); scrub.step = '1';
    } else {
      scrub.min = '0'; scrub.max = '1000'; scrub.step = '1';
    }
  }
  reducedMotion.addEventListener('change', applyMotionMode);
  applyMotionMode();

  // render + sync the controls on every tick (cheap: unchanged attributes are skipped)
  gsap.ticker.add(() => {
    render();
    const k = currentStep();
    const playing = !tl.paused() && tl.isActive();
    playBtn.textContent = playing ? 'Pause' : tl.progress() >= 1 ? 'Replay' : 'Play';
    playBtn.hidden = reduced();
    speedBox.hidden = reduced(); // still images have no playback speed
    const n = currentStop();
    prevBtn.disabled = reduced() ? n === 0 : tl.time() <= 0.001;
    nextBtn.disabled = reduced() ? n === stops.length - 1 : k === chapters.length - 1;
    if (!scrubbing) scrub.value = String(reduced() ? n : Math.round(tl.progress() * 1000));
    const inStep = stops.filter(st => st.k === k).length;
    const part = inStep > 1 ? ` (${n - firstStop(k) + 1}/${inStep})` : '';
    time.textContent = reduced() ? `step ${k + 1} of ${chapters.length}${part}` : `${mmss(tl.time())} / ${mmss(tl.duration())}`;
    chapterBtns.forEach((b, i) => {
      b.classList.toggle('active', i === k);
      b.setAttribute('aria-current', i === k ? 'step' : 'false');
    });
  });

  return {
    /** True when the film is shown as still images (reduced motion, not overridden). */
    isStill: reduced,
    /** On the still image of a step that lists several captions: those caption indices; otherwise null. */
    stillCaptions(): readonly number[] | null {
      if (!reduced()) return null;
      const k = chapters.findIndex((_, i) => Math.abs(tl.time() - ends[i]) < 1e-4);
      return k >= 0 ? chapters[k].stillCaptions ?? null : null;
    },
    goTo,
    /** ?t=<seconds> jumps to a time, ?at=<label> to the final frame of a step; both stay paused. */
    applyUrl(params: URLSearchParams): boolean {
      const t = params.get('t'), at = params.get('at');
      if (t !== null && Number.isFinite(Number(t))) { tl.pause(); tl.seek(Number(t)); return true; }
      const k = chapters.findIndex(c => c.label === at);
      const dt = params.get('dt');
      if (k >= 0) { tl.pause(); tl.seek(dt !== null && Number.isFinite(Number(dt)) ? starts[k] + Number(dt) : ends[k]); return true; }
      if (at !== null && tl.labels[at] !== undefined) { tl.pause(); tl.seek(tl.labels[at]); return true; } // e.g. a still image
      return false;
    },
  };
}
