/** The whole film: every scene on one GSAP timeline, with one list of chapters and captions. */
import { gsap } from 'gsap';
import type { Scene1Data, Scene2Data, Scene3Data } from '../core/lgvExample';
import type { Scene0Data } from '../core/tilingExample';
import { addScene0, scene0Captions, SCENE0_CHAPTERS } from './scene0';
import { addScene1, SCENE1_CAPTIONS, SCENE1_CHAPTERS } from './scene1';
import { addScene2, SCENE2_CAPTIONS, SCENE2_CHAPTERS } from './scene2';
import { addScene3, scene3Captions, SCENE3_CHAPTERS } from './scene3';
import { addScene4, SCENE4_CAPTIONS, SCENE4_CHAPTERS } from './scene4';
import type { Scene4Data } from '../core/stripsExample';
import type { Scene5Data } from '../core/hexagonLgv';
import { addScene5, scene5Captions, SCENE5_CHAPTERS } from './scene5';
import type { Chapter } from './timeline';
import type { View } from './view';

export interface Film {
  tl: gsap.core.Timeline;
  chapters: readonly Chapter[];
  captions: readonly string[];
}

/** Still captions of a scene's chapters, made absolute (they are given relative to the scene's first caption). */
const withOffset = (chs: readonly Chapter[], cap: number): Chapter[] =>
  chs.map(c => (c.stillCaptions ? { ...c, stillCaptions: c.stillCaptions.map(i => i + cap) } : c));

export function buildFilm(view: View, s0: Scene0Data, s1: Scene1Data, s2: Scene2Data, s3: Scene3Data, s4: Scene4Data, s5: Scene5Data): Film {
  const tl = gsap.timeline({ paused: true });
  const cap0 = scene0Captions(s0);
  const cap3Text = scene3Captions(s3);
  const cap5Text = scene5Captions(s5);
  const cap1 = cap0.length, cap2 = cap1 + SCENE1_CAPTIONS.length, cap3 = cap2 + SCENE2_CAPTIONS.length, cap4 = cap3 + cap3Text.length, cap5 = cap4 + SCENE4_CAPTIONS.length;
  const end0 = addScene0(tl, view, s0);
  const end1 = addScene1(tl, view, s1, end0, cap1);
  const end2 = addScene2(tl, view, s2, end1, cap2);
  const end3 = addScene3(tl, view, s2, s3, end2, cap3);
  const end4 = addScene4(tl, view, s4, end3, cap4);
  addScene5(tl, view, s5, end4, cap5);
  return {
    tl,
    chapters: [...SCENE0_CHAPTERS, ...SCENE1_CHAPTERS, ...SCENE2_CHAPTERS, ...SCENE3_CHAPTERS, ...SCENE4_CHAPTERS, ...withOffset(SCENE5_CHAPTERS, cap5)],
    captions: [...cap0, ...SCENE1_CAPTIONS, ...SCENE2_CAPTIONS, ...cap3Text, ...SCENE4_CAPTIONS, ...cap5Text],
  };
}
