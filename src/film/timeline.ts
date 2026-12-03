/**
 * Shared timeline helpers. Every tween is a fromTo with explicit start values, so
 * the picture at any time depends only on that time, never on how the playhead got there.
 */
import type { View } from './view';

export interface Chapter {
  readonly label: string;
  readonly title: string;
  /** Scene the chapter belongs to; the chapter bar groups by it. */
  readonly group: string;
  /**
   * Captions shown together on the still image of this step (reduced motion), instead of
   * only the last one. Relative to the scene's first caption until buildFilm makes them absolute.
   */
  readonly stillCaptions?: readonly number[];
  /**
   * Timeline labels of several still images for this step (reduced motion), in order, instead of
   * only its final frame; the transport steps through them one by one.
   */
  readonly stills?: readonly string[];
}

export interface Tweener {
  /** Animate one view parameter from `from` to `to`, starting at absolute time `at`. */
  tw(prop: keyof View, from: number, to: number, at: number, dur: number, ease?: string): void;
  /** Switch to caption k (the previous caption must be k - 1) at time `at`. */
  caption(k: number, at: number): void;
}

export function tweener(tl: gsap.core.Timeline, view: View): Tweener {
  const tw: Tweener['tw'] = (prop, from, to, at, dur, ease = 'power2.inOut') => {
    tl.fromTo(view, { [prop]: from }, { [prop]: to, duration: dur, ease, immediateRender: false }, at);
  };
  return { tw, caption: (k, at) => tw('caption', k - 1, k, at, 0.001, 'none') };
}
