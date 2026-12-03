/**
 * The view parameters of the whole film. The GSAP timeline animates only these numbers;
 * the renderer turns (data, view) into SVG. Any two moments with equal view
 * parameters therefore look identical, which keeps scrubbing consistent.
 */
export interface View {
  /** Index of the caption shown (rounded). */
  caption: number;

  // ---------------- scene 0: the rhombus tiling problem

  /** Vertices and lines (0..3, one direction after another) of the triangles cutting the plane, and their dimming. */
  latPts: number;
  latLines: number;
  latDim: number;
  /** Hexagon outline, its unit triangles, side labels. */
  hexIn: number;
  triIn: number;
  sideIn: number;
  /** Rhombus panel: pairs of triangles appear (0..3) and merge into rhombi (0..3). */
  rhPair: number;
  rhMerge: number;
  /** Rhombi of the first tiling placed one by one (k + fraction), then the index of the tiling shown (rounded down). */
  build: number;
  shown: number;
  /** The question in the top band, and scene 0 fading out when scene 1 begins. */
  qIn: number;
  s0Out: number;

  // ---------------- scene 1: the setting

  /** 0..1 sweeps: vertices appear, then edges are drawn. */
  vertIn: number;
  edgeIn: number;

  /** 0..1 sweeps over A_1..A_3 and B_1..B_3. */
  srcIn: number;
  sinkIn: number;

  /** Example path: drawn fraction and opacity. */
  exDraw: number;
  exAlpha: number;

  /** Example family: drawn fraction of P_1, P_2, P_3, overall opacity, sigma panel. */
  fam1: number;
  fam2: number;
  fam3: number;
  famAlpha: number;
  sigmaIn: number;

  /** 0 = graph centred, 1 = graph moved left to make room for the matrix. */
  graphShift: number;
  matIn: number;

  /** Counting the focus entry: counter visibility, paths shown so far (k + fraction), flight of the number into its cell. */
  cntIn: number;
  cntPath: number;
  cntFly: number;

  /** Remaining entries: q + fraction while entry q of fillOrder is being filled. */
  fill: number;

  // ---------------- scene 2: the Leibniz formula as a signed count of families

  /** Leibniz formula in the top band, and the final statement that replaces it. */
  formulaIn: number;
  finalIn: number;

  /** The focus permutation: cells (i, sigma(i)) highlighted with its notation, and sinks recoloured by pairing. */
  permIn: number;
  pairIn: number;
  /** sign(sigma) line. */
  signIn: number;

  /** Paths A_i -> B_sigma(i) for i = 0, 1, 2 (k + fraction), their opacity, and the product line. */
  srcPaths: number;
  srcPathsAlpha: number;
  prodIn: number;

  /** Families with the focus sigma flashed one after another (k + fraction), and the family counter. */
  famFlash: number;
  famCntIn: number;

  /** 1 = graph hidden to make room for the table; the notes under the matrix fade with it. */
  graphFade: number;
  /** Rows of the table of all permutations (k + fraction), the column total, and det M under the matrix. */
  tableIn: number;
  totalIn: number;
  detIn: number;

  // ---------------- scene 3: the tail-swapping involution and the LGV lemma

  /** Rule card visibility, and the line being applied (rounded; 0 = none, 5 = "does nothing"). */
  ruleIn: number;
  ruleLine: number;
  /** Example A on the graph, and the tail swap (0 = F, 1 = phi(F)). */
  exAIn: number;
  swap: number;
  /** Marks of the rule: i, shared vertices along P_i (before / after the swap), v, j. */
  markI: number;
  markShared: number;
  markShared2: number;
  markV: number;
  markJ: number;
  /** Notes under the rule card: F, phi(F), phi(phi(F)), and "phi(F) = F" for the fixed point. */
  note1: number;
  note2: number;
  note3: number;
  noteFix: number;
  /** The non-intersecting family shown as a fixed point. */
  fixIn: number;
  /** Summary of the three properties (k + fraction over its lines). */
  propIn: number;
  /** Cancellation board: families as cards, pairs matched and removed (k + fraction), and the sum line. */
  boardIn: number;
  pairsGone: number;
  sumIn: number;
  /** The LGV lemma in the top band. */
  lemmaIn: number;

  // ---------------- scene 4: strips, paths and the shear to Z^2

  /** The tiling picture of scene 4. */
  s4In: number;
  /** The hidden lattice: lines of the patch, lattice points (in, then out), basis vectors e1, e2 (in, then out). */
  s4Lat: number;
  s4Pts: number;
  s4Basis: number;
  /** Panel: a triangle's vertical edge (fact 1), the three kinds of rhombi (0..3), and the panel fading out. */
  factTri: number;
  kindsIn: number;
  kindsOut: number;
  /** Dimming of the rhombi, and the local-rule pair around one vertical edge. */
  dimAll: number;
  ruleEdge: number;
  /** Strips growing, strip after strip ((a + b) steps each; k (a + b) + steps). */
  grow: number;
  /** Column guides, the vertical edges of the strips, checks on vertical / horizontal rhombi. */
  colGuides: number;
  stripEdges: number;
  vertCheck: number;
  horizCheck: number;
  /** Strips as paths through the lower endpoints, rhombi fading back, labels A_k / B_k, the step rule +e1 / +e2. */
  toDots: number;
  rhFade: number;
  abLabels: number;
  ruleArrows: number;
  /** Converse: everything of the first tiling cleared, the new paths drawn (0..a+b), their strips grown (0..a+b),
   *  the lower and upper sides marked. */
  clearAll: number;
  draw2: number;
  grow2: number;
  boundIn: number;
  /** The way back, beat by beat: one uncovered triangle and its vertical edge, its partner across that edge,
   *  the strip edges on the left and right sides, the two triangles merged, then all remaining pairs at once. */
  wbTri: number;
  wbPartner: number;
  wbSides: number;
  /** A phantom strip through the edge (it would cover both triangles), and that phantom crossed out. */
  wbPhantom: number;
  wbCross: number;
  wbMerge: number;
  refill2: number;
  /** The bijection statement (lattice version), the shear parameter t, and the conclusion (Z^2 version). */
  conclIn: number;
  shearT: number;
  concl2In: number;

  // ---------------- scene 5: LGV on the hexagon's graph, the binomial matrix, the answer

  /** Scene 5 on screen; the graph G: vertices, edges, diagonals u + w = s, sources and sinks. */
  s5In: number;
  s5Vert: number;
  s5Edge: number;
  s5Diag: number;
  /** The static labels u + w = s of the diagonals (only in the graph step). */
  s5DiagLab: number;
  s5Ends: number;
  /** The diagonal argument: the family with sigma != id drawn, the plot of d(s), the sweep (visibility, s), d = 0, all of it fading out. */
  s5Cross: number;
  s5Plot: number;
  s5SweepIn: number;
  s5Sweep: number;
  s5Zero: number;
  s5CrossOut: number;
  /** The diagonal argument: endpoints d(0), d(a + b) marked, and the zero line marked (intermediate value theorem). */
  s5EndHint: number;
  s5IVT: number;
  /** LGV gives the count: a non-intersecting family, and the three statements in the top band. */
  s5NI: number;
  s5Lemma: number;
  s5Lemma2: number;
  s5Lemma3: number;
  /** The matrix entries: matrix, halos on A_k / B_m, note lines on the steps (0..2), paths counted (k + fraction),
   *  the other entries filled (k + fraction), the zero case. */
  s5Mat: number;
  s5Halo: number;
  s5Steps: number;
  s5Count: number;
  s5Fill: number;
  s5ZeroNote: number;
  /** The example: det M, graph and matrix fading out, family / tiling pairs (k + fraction), pairs fading out. */
  s5Det: number;
  s5GraphOut: number;
  s5Gallery: number;
  s5GalOut: number;
  /** The answer: the formula, and the rows of the table (k + fraction). */
  s5Answer: number;
  s5Table: number;
}

export const initialView = (): View => ({
  caption: 0,
  latPts: 0, latLines: 0, latDim: 0, hexIn: 0, triIn: 0, sideIn: 0,
  rhPair: 0, rhMerge: 0, build: 0, shown: 0, qIn: 0, s0Out: 0,
  vertIn: 0, edgeIn: 0,
  srcIn: 0, sinkIn: 0,
  exDraw: 0, exAlpha: 1,
  fam1: 0, fam2: 0, fam3: 0, famAlpha: 1, sigmaIn: 0,
  graphShift: 0, matIn: 0,
  cntIn: 0, cntPath: 0, cntFly: 0,
  fill: 0,
  formulaIn: 0, finalIn: 0,
  permIn: 0, pairIn: 0, signIn: 0,
  srcPaths: 0, srcPathsAlpha: 1, prodIn: 0,
  famFlash: 0, famCntIn: 0,
  graphFade: 0, tableIn: 0, totalIn: 0, detIn: 0,
  ruleIn: 0, ruleLine: 0, exAIn: 0, swap: 0,
  markI: 0, markShared: 0, markShared2: 0, markV: 0, markJ: 0,
  note1: 0, note2: 0, note3: 0, noteFix: 0,
  fixIn: 0, propIn: 0,
  boardIn: 0, pairsGone: 0, sumIn: 0,
  lemmaIn: 0,
  s4In: 0, s4Lat: 0, s4Pts: 0, s4Basis: 0, factTri: 0, kindsIn: 0, kindsOut: 0, dimAll: 0, ruleEdge: 0, grow: 0,
  colGuides: 0, stripEdges: 0, vertCheck: 0, horizCheck: 0,
  toDots: 0, rhFade: 0, abLabels: 0, ruleArrows: 0,
  clearAll: 0, draw2: 0, grow2: 0, boundIn: 0, wbTri: 0, wbPartner: 0, wbSides: 0, wbPhantom: 0, wbCross: 0, wbMerge: 0, refill2: 0,
  conclIn: 0, shearT: 0, concl2In: 0,
  s5In: 0, s5Vert: 0, s5Edge: 0, s5Diag: 0, s5DiagLab: 0, s5Ends: 0,
  s5Cross: 0, s5Plot: 0, s5SweepIn: 0, s5Sweep: 0, s5Zero: 0, s5CrossOut: 0, s5EndHint: 0, s5IVT: 0,
  s5NI: 0, s5Lemma: 0, s5Lemma2: 0, s5Lemma3: 0,
  s5Mat: 0, s5Halo: 0, s5Steps: 0, s5Count: 0, s5Fill: 0, s5ZeroNote: 0,
  s5Det: 0, s5GraphOut: 0, s5Gallery: 0, s5GalOut: 0,
  s5Answer: 0, s5Table: 0,
});
