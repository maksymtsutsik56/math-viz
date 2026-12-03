import 'katex/dist/katex.min.css';
import './style.css';
import { buildScene1Data, buildScene2Data, buildScene3Data } from './core/lgvExample';
import { buildScene0Data } from './core/tilingExample';
import { buildScene4Data } from './core/stripsExample';
import { buildScene5Data } from './core/hexagonLgv';
import { createCaptionRenderer } from './film/captions';
import { buildFilm } from './film/film';
import { createPlayer } from './film/player';
import { initialView } from './film/view';
import { createScene1Renderer } from './render/scene1Render';
import { createScene2Renderer } from './render/scene2Render';
import { createScene3Renderer } from './render/scene3Render';
import { createScene0Renderer } from './render/scene0Render';
import { createScene4Renderer } from './render/scene4Render';
import { createScene5Renderer } from './render/scene5Render';
import { createShearLab } from './widgets/shearLab';

const s0 = buildScene0Data();
const s1 = buildScene1Data();
const s2 = buildScene2Data(s1);
const s3 = buildScene3Data(s1);
const s4 = buildScene4Data(s0.tilings[s0.tilings.length - 1], s0.a, s0.b, s0.c);
const s5 = buildScene5Data(s0.a, s0.b, s0.c);
const view = initialView();

const svgEl = document.querySelector<SVGSVGElement>('#film-svg')!;
const overlay = document.querySelector<HTMLElement>('#film-overlay')!;
const captionEl = document.querySelector<HTMLElement>('#film-caption')!;
const controls = document.querySelector<HTMLElement>('#film-controls')!;

const film = buildFilm(view, s0, s1, s2, s3, s4, s5);
const scene1 = createScene1Renderer(svgEl, overlay, s1);
const renderScene2 = createScene2Renderer(scene1.handles, s1, s2);
const renderScene3 = createScene3Renderer(scene1.handles, s1, s3);
const renderScene0 = createScene0Renderer(svgEl, overlay, s0);
const renderScene4 = createScene4Renderer(svgEl, overlay, s4);
const renderScene5 = createScene5Renderer(svgEl, overlay, s5);
const renderCaption = createCaptionRenderer(captionEl, film.captions);
let stillCaptions: () => readonly number[] | null = () => null;
const render = (): void => { renderScene0(view); scene1.render(view); renderScene2(view); renderScene3(view); renderScene4(view); renderScene5(view); renderCaption(view, stillCaptions()); };

const { tl } = film;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const player = createPlayer({ host: controls, tl, chapters: film.chapters, render, reducedMotion });
stillCaptions = player.stillCaptions;

const params = new URLSearchParams(location.search);
const fromUrl = player.applyUrl(params);
render();
if (import.meta.env.DEV && params.has('scrubcheck')) {
  const snapshot = (): string => svgEl.innerHTML + captionEl.innerHTML + overlay.innerHTML;
  void import('./film/scrubCheck').then(m => m.runScrubCheck(tl, render, snapshot));
} else if (!fromUrl && !player.isStill()) tl.play();

// handy in the console: film.tl.seek('total'), film.view, film.s2.terms
Object.assign(window, { film: { tl, view, s0, s1, s2, s3, s4, s5 } });

// interactive blocks below the film
createShearLab(document.querySelector<HTMLElement>('#shear-lab')!, s4);
