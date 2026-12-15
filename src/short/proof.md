# Counting rhombus tilings: the full proof

The film above shows the idea. Here are the details.

> Theorem. The number of rhombus tilings of the $a \times b \times c$ hexagon is
> $$T(a,b,c) \;=\; \det\left[\binom{a+b}{\,b+i-j\,}\right]_{i,j=1}^{c},$$
> where $\binom{n}{k} = 0$ if $k<0$ or $k>n$.

The proof has three steps:

1. The LGV lemma. A determinant counts groups of paths that never touch each other.
2. Tilings are paths. Each tiling is the same thing as such a group of paths on the lattice.
3. Counting paths. Each entry of the matrix is a binomial coefficient.

## The LGV lemma

### Setting

Take a directed graph $G$ with no cycles, sources $A_1,\dots,A_n$ and sinks $B_1,\dots,B_n$. Let $m_{i,j}$ be the number of paths from $A_i$ to $B_j$, and $M = (m_{i,j})$.

A group of paths is a permutation $\sigma$ together with one path from each source $A_i$ to the sink $B_{\sigma(i)}$. It is non-intersecting if no two of its paths share a vertex.

> Lemma (LGV).
> $$\det M \;=\; \sum_{\text{non-intersecting groups}} \operatorname{sign}(\sigma).$$

### The sign of a permutation

$\operatorname{sign}(\sigma) = (-1)^{\text{number of inversions}}$, where an inversion is a pair $p<q$ with $\sigma(p)>\sigma(q)$. The only fact we need: swapping two entries of a permutation flips its sign.

### The determinant as a sum over groups

The Leibniz formula says

$$\det M = \sum_{\sigma} \operatorname{sign}(\sigma)\, m_{1,\sigma(1)}\, m_{2,\sigma(2)} \cdots m_{n,\sigma(n)}.$$

For a fixed $\sigma$, we choose a path for each source independently, so the product counts all groups with this $\sigma$. Therefore

$$\det M \;=\; \sum_{\text{all groups}} \operatorname{sign}(\sigma) \;=\; \sum_{\text{intersecting}} \operatorname{sign}(\sigma) \;+\; \sum_{\text{non-intersecting}} \operatorname{sign}(\sigma).$$

We show the intersecting part is $0$ by pairing up the intersecting groups so that the two groups in each pair have opposite signs.

### The swap rule $\varphi$

Take an intersecting group and:

1. let $i$ be the smallest index whose path $P_i$ touches another path;
2. let $v$ be the first vertex on $P_i$ that is shared with another path;
3. let $j$ be the smallest other index whose path $P_j$ goes through $v$.

Then swap the tails of $P_i$ and $P_j$ after $v$. Note that $j > i$: otherwise $P_j$ would be an earlier path that touches another one.

Three things to check:

− We still get paths. The new $P_i$ goes from $A_i$ to the old end of $P_j$. It cannot visit a vertex twice, because that would close a cycle, and $G$ has none. The permutation becomes $\sigma$ with entries $i$ and $j$ swapped.
− The sign flips.
− Doing it twice gives back the original group. The swap only moves pieces of paths around, so the same vertices are shared as before. The paths before $P_i$ are unchanged and still touch nothing, so we pick the same $i$. $P_i$ is unchanged up to $v$, so we pick the same $v$. The same paths pass through $v$, so we pick the same $j$. The second swap puts the tails back.

## Tilings and non-intersecting paths

### The lattice and the hexagon

The lattice is spanned by

$$e_1 = \left(\tfrac{\sqrt3}{2}, \tfrac12\right) \text{ (up-right)}, \qquad e_2 = \left(\tfrac{\sqrt3}{2}, -\tfrac12\right) \text{ (down-right)},$$

with $60^\circ$ between them. The vertical unit vector is $u = e_1 - e_2$.

The lattice points lie in vertical columns:

− a step $+e_1$ or $+e_2$ moves one column to the right, and half a unit up or down;
− two points in the same column are a whole number of units apart.

The hexagon has a vertical left side made of $c$ unit edges in column $0$, and a vertical right side made of $c$ unit edges in column $a+b$.

### The rhombi

| type | sides along | vertical sides |
|---|---|---|
| horizontal | $e_1, e_2$ | none (its short diagonal is vertical) |
| up | $e_1, u$ | two, one column apart |
| down | $e_2, u$ | two, one column apart |

The up and down rhombi are the vertical rhombi. Each one sits between two neighbouring columns.

Every unit triangle has one vertical side. Call it ◁ if that side is on its right, and ▷ if it is on its left. A horizontal rhombus is a ◁ and a ▷ glued along their vertical side.

### Paths that never meet keep their order

> Lemma O. Two paths make steps $+e_1$ or $+e_2$ through the same columns. One starts above the other, and they never share a point. Then the upper one stays above the lower one, by at least $1$, in every column.

Why. The height gap between them is a whole number. It changes by at most $1$ per column and is never $0$, so it cannot jump from positive to negative. $\square$

### From a tiling to lines

Fix a tiling. The key observation:

> If a vertical edge inside the hexagon is a side of one tile, then the tile on the other side also has it as a side, and that tile is a vertical rhombus.

Why. Look at the triangle across the edge. It can't be glued to its neighbour across this edge, because that neighbour already belongs to the first tile. So it is glued along a slanted side, which makes the edge a side of its tile. A rhombus with a vertical side is a vertical rhombus. $\square$

The same holds at the left side of the hexagon: only one triangle there is inside, and its tile is a vertical rhombus.

So, starting from any unit edge of the left side, the next rhombus is always forced, and each one moves the line one column to the right. After $a+b$ steps the line reaches the right side. Moreover:

− A line can also be traced backwards in only one way, so two lines never share an edge.
− By Lemma O the lines keep their order, so the $k$-th line from the bottom ends at the $k$-th edge of the right side.
− Every vertical rhombus lies on some line: trace it back to the left side.

### From lines to paths

Replace each line by the lower endpoints of its vertical edges. An up-rhombus becomes a step $+e_1$, and a down-rhombus a step $+e_2$.

So we work on the graph $G$ whose vertices are the lattice points, with edges $p \to p+e_1$ and $p \to p+e_2$. It has no cycles, because every edge moves to the right. Let:

− $A_k$ be the bottom of the $k$-th unit edge of the left side;
− $B_k$ be the bottom of the $k$-th unit edge of the right side.

Every tiling gives a non-intersecting group of paths from $A_k$ to $B_k$, with $\sigma = \mathrm{id}$.

### Every non-intersecting group has $\sigma = \mathrm{id}$

All paths start in column $0$ in the order $A_1, \dots, A_c$ from the bottom up, and they all end in column $a+b$. By Lemma O they keep their order, so the path from $A_k$ ends at $B_k$.

That is why $\det M$ counts tilings without any minus signs.

### The paths stay inside the hexagon

The lowest possible path from $A_1$ to $B_1$ makes all its $e_2$ steps first and then all its $e_1$ steps. That is exactly the bottom boundary of the hexagon, so $P_1$ never goes below it. In the same way, the top path, together with its vertical edges, never goes above the top boundary. All the other paths lie in between.

### From paths back to the tiling

Given a non-intersecting group of paths:

1. Put a vertical rhombus on every step: an up-rhombus on a step $+e_1$ and a down-rhombus on a step $+e_2$. These rhombi fit inside the hexagon, because the paths stay inside it, and do not overlap, by Lemma O.
2. The rest is forced. The leftover region has no vertical edges on its boundary: the left and right sides are used up by the lines, and the lines' own boundaries are slanted zigzags. So every ◁ in the region has to be glued to the ▷ on its right, and that ▷ is also in the region. There is exactly one way to fill it with horizontal rhombi.
3. Both constructions undo each other, so they are a bijection.

> Proposition. Tilings of the hexagon correspond one-to-one to non-intersecting groups of paths from $A_k$ to $B_k$, and all of these groups have $\sigma=\mathrm{id}$.

## Counting

### The number of paths

Shear the lattice so that $e_2$ becomes a step right and $e_1$ a step up. Paths and their intersections don't change. The sources and sinks become

$$A_i = (1-i,\ i-1), \qquad B_j = (b+1-j,\ a+j-1).$$

A path with $w$ steps right and $h$ steps up is determined by choosing which of its $w+h$ steps go right, so there are $\binom{w+h}{w}$ of them. From $A_i$ to $B_j$,

$$w = b+i-j, \qquad h = a+j-i, \qquad\text{so}\qquad m_{i,j} = \binom{a+b}{\,b+i-j\,}.$$

### Conclusion

$$\begin{aligned}
T(a,b,c) 
&= \det M && \text{(LGV)} \\
&= \det\left[\binom{a+b}{b+i-j}\right]_{i,j=1}^{c}. && \blacksquare
\end{aligned}$$
