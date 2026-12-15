# Промпти до короткого фільму

Мої повідомлення AI-асистенту (Claude Code), якими я крок за кроком задавав короткий фільм і статтю під ним.
Тексти наведено дослівно, з усіма описками; лише одну формулу, що зламалась при копіюванні, записано в один рядок. Повідомлення не про візуалізацію (git, здача роботи тощо) пропущено.

## Задум

> Alright the whole thing Im keeping the history in the git, but I want to create a shorter version of the film that would no be super formal but very visual

> I thinhking of an idea of making a video shorter and then providing a full proof with visualizations below. what do you think about it ?

> yeah nice we create a shorter animation step by step in the separate window

## Початок: шестикутник і розбиття

> Note: I want all text in the window not down below, but we will try to make it minimal. Put the text in the window and delete one that's below to the stages Im going to talk about. This applies to further my messages too. First you show just hexagon and rhombus of three different orientations you dont need to show the vertices of the lattice inside them though. You put "a hexagon and a rhombus of 3 different orientations" and then you show this scene where the tailings alter and you say "how many tilings of the hexagon exist ?"

## Граф, джерела, стоки, матриця

> Show a acyclic directed graph and say the same wording. They there are sources and there are sinks. Show that matrix M is going to count pathes from think i to think j but show it like on the example showing sth like m_{1,2} = # different pathes A_1 -> B_1.

## Формула Лейбніца

> Show whis formula for our case where there are 3 by 3 matrix, say that a sigma is different permetuations of the labels. There are number of the configurations of which sources have their pathes to which sinks that can be represented by such permetuatoons and show a few examples by showing the notation of the permetuation and showing a single representatiove pathes for each config. then say that each sum entry in the det formula, i mean say that each entry in \sum and so on ... is by a product rule a number of different groups of pathes relating to a certain permetuation multiplied by a sign.

> when you write this M1,2 M2,1 M3,3 = 8 add "different groups of pathes for this permetuation" but make sure it fits the scene

## Інволюція (обмін хвостів)

> Now you need to clear the scene of matrix and formulas. Say that in fact there is a bijection between elements of different signs of groups in which there is an intersection. List the rules of the involution as you demonstrate each on a sample groups of pathes with intersection. Then you say that exactly two elements of the resulting group's permetuation have swaped so it changed sign and now run the same rules to show it back the result to what we had at the beginning, say that it does nothing to groups without intersection(without example)

> You need to put them in the table one by one, after you have already shown the previous and do not show in the table that is does nothing to nonintersecting groups

## Лема LGV

> Now tell that the intersecting groups cancel each other in the sum(but do no show as in the big film the process of them cancelling each other). Then tell that the det counts nonintersecting groups with signes.

## Ґратка, ромби, лінії

> Now put the hexagon in the lattice as before, show the basis vectors and the angle between them but do not say anything. Now show 2 types of rhombuses vertical and a horizontal. Now say that we start at each unit edge of te lattice at left vertical edge of the hexagon and we draw a line passing throught vertical edges of the consequently vertical rhombuses. Say they do not intersect and reach the vertical edges at the right, like make them touch them after you show this text on the screen.

## Від ліній до шляхів і назад

> Now represent each strip by it's lower endpoint. say it too. Now it's lines passing through vertices of the lattice moving along +e_1 and +e_2. We can set a directed graph here(show it). Show which points are sources and which are sink and label them with numbers. Now say but do not show anything: "every rhombus tilling of the hexagon sets a nonintersecting group of path with identical permetuation on the graph below". Now you show that every such groupg of pathes on the graph if we pick them up a bit sets the strips and then tiling(do not say nothing except that the pathes sets the tiling)

> bro you don't actually don't need to say explicitly it is oarticularly a identical permetuation

## Бієкція, зсув і формула для кількості шляхів

> "And conversly, the pathes set the tiling" write the last text as this. So there is a bijection between tilings and different groups of pathes on the graph we described. So we can count them by computing the determinant of M where M is a matrix of number of pathes A_i -> B_i. Now let's shear this lattice for convinience and counting number of different pathes is described by an famous formula show it, and highlight the width and height of the rectange on which opposite angles lies A_i and B_i but do not the full rectangle.

## Фінал

> In the end tell that in the a \times b \times c hexagon the matrix is like and show the look of the general member.

> T(a,b,c)=det[C(a+b, b+i−j)]_{i,j=1}^c, I want that you write this in the end of the video but not the big c \times c matrix

## Стаття з доведенням під фільмом

> Now I need to create a detailed text below with animations clarigying all moments that are not as obvious and need to be proven. Can you think of such moments ?

> Can you provide a full proof of this fact. Make it structured and readable in text. Use latex for all of the formulas

> yeah can you put it like an article below the short film?

> I've made a bit changes I deleted sections that I think I don't need but can you make a sections more human-readable, can you make them simpler and shorter even f it means losing a little bit of formality

> there is a proof article 1 md. Can you delete all those numbers before the sections. Caan you delete bold and italica everywhere and change for mormal text. Change long - for a minuses. But let > be

## Оформлення сторінки

> Can you propose how can we change the design of the page a little bit, content is fully completed

> I mean like the color scheme and the stuff

> Let me try style A that you proposed
