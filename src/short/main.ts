import 'katex/dist/katex.min.css';
import '../style.css';
import { buildScene1Data, buildScene3Data } from '../core/lgvExample';
import { shortSigma } from '../core/shortLeibniz';
import { buildScene4Data } from '../core/stripsExample';
import { buildScene0Data } from '../core/tilingExample';
import { createPlayer } from '../film/player';
import { createScene1Renderer } from '../render/scene1Render';
import { createScene3Renderer } from '../render/scene3Render';
import { createScene4Renderer } from '../render/scene4Render';
import { createShortGraphRenderer } from '../render/shortGraphRender';
import { createShortInvolutionRenderer } from '../render/shortInvolutionRender';
import { createShortLeibnizRenderer } from '../render/shortLeibnizRender';
import { createShortRenderer } from '../render/shortRender';
import { mountProofArticle } from './article';
import { buildShortFilm, initialShortView, SHORT_CHAPTERS, SHORT_RULE_CARD, SHORT_SIGMAS, SHORT_TEXTS, withShortFocus } from './shortFilm';

const d = buildScene0Data(2, 2, 2, 12);
const s1 = withShortFocus(buildScene1Data());
const s3 = buildScene3Data(s1);
const ex = SHORT_SIGMAS.map(s => shortSigma(s1, s));
const s4 = buildScene4Data(d.tilings[d.tilings.length - 1], d.a, d.b, d.c);
const view = initialShortView();

const svgEl = document.querySelector<SVGSVGElement>('#film-svg')!;
const overlay = document.querySelector<HTMLElement>('#film-overlay')!;
const controls = document.querySelector<HTMLElement>('#film-controls')!;

const tl = buildShortFilm(view, d, s1, ex);
// the scene 1 renderer clears the stage when it is created, so it comes first
const scene1 = createScene1Renderer(svgEl, overlay, s1, { counter: false });
const renderLeibniz = createShortLeibnizRenderer(scene1.handles, s1, ex);
const renderRule = createScene3Renderer(scene1.handles, s1, s3, SHORT_RULE_CARD);
const renderInvolution = createShortInvolutionRenderer(scene1.handles, s3);
const renderStrips = createScene4Renderer(svgEl, overlay, s4, {
  twoTypes: true,
  stripGrow: v => (v as typeof view).shStrips,
  lift: v => (v as typeof view).shLift,
  converseAlpha: v => 1 - (v as typeof view).shTileOut,
});
const renderGraph = createShortGraphRenderer(renderStrips, overlay, d.a, d.b, d.c);
const renderShort = createShortRenderer(svgEl, overlay, d, SHORT_TEXTS);
const render = (): void => {
  scene1.render(view); renderLeibniz(view); renderRule(view); renderInvolution(view); renderStrips(view); renderGraph(view); renderShort(view);
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const player = createPlayer({ host: controls, tl, chapters: SHORT_CHAPTERS, render, reducedMotion });

const fromUrl = player.applyUrl(new URLSearchParams(location.search));
render();
if (!fromUrl && !player.isStill()) tl.play();

Object.assign(window, { film: { tl, view } });

mountProofArticle(document.getElementById('proof') as HTMLElement);
