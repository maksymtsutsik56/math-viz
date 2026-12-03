/**
 * Interactive block: the scene-4 picture with a slider for the shear parameter t.
 * Uses the same ShearPicture as the film.
 */
import type { Scene4Data } from '../core/stripsExample';
import { texToHtml } from '../film/captions';
import { createShearPicture, squaresFade, stripFill } from '../render/shearPicture';
import { svg } from '../render/svg';

export function createShearLab(host: HTMLElement, d: Scene4Data): void {
  host.innerHTML = `
    <h2>Shear lab</h2>
    <p class="lab-note">${texToHtml(String.raw`Drag $t$ to apply $M(t) = (1 - t)\,I + t\,L$ to the tiling, its strips and the lower endpoints of their vertical edges.`)}</p>
    <div class="lab-stage"></div>
    <label class="lab-slider"><span class="lab-t"></span><input type="range" min="0" max="1000" value="0" aria-label="Shear parameter t"></label>`;
  const stage = host.querySelector<HTMLElement>('.lab-stage')!;
  const root = svg('svg', { viewBox: '0 0 960 640', role: 'img', 'aria-label': 'Tiling, strips and paths under the shear' }, stage);
  const pic = createShearPicture(root, d, { scale: 112, centre: { x: 480, y: 320 }, patch: 1.6 });
  const range = host.querySelector<HTMLInputElement>('input')!;
  const out = host.querySelector<HTMLElement>('.lab-t')!;

  const draw = (): void => {
    const t = Number(range.value) / 1000;
    out.innerHTML = texToHtml(`$t = ${t.toFixed(2)}$`);
    pic.draw({
      t,
      latticeAlpha: 0.5 + 0.5 * t,
      pointsAlpha: 0,
      hexAlpha: 1,
      triAlpha: 0,
      rhombi: d.tiling.map((_, q) => {
        const k = d.stripOf[q];
        return k < 0
          ? { alpha: 0.75 * squaresFade(t), tint: 0, tintColor: '#000000', outline: 0, outlineColor: '#000000' }
          : { alpha: 0.85, tint: 1, tintColor: stripFill(k), outline: 0, outlineColor: '#000000' };
      }),
      stripLines: d.strips.map(() => ({ drawn: d.a + d.b, toDots: 1, alpha: 1 })),
      dotsAlpha: 1,
      labelsAlpha: 1,
    });
  };
  range.addEventListener('input', draw);
  draw();
}
