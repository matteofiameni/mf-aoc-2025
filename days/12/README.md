# Day 12: Packing bay

[Read the puzzle](https://adventofcode.com/2025/day/12)

![Part 1 at region 35 of 40: the presents searched into the region, the two bounds, and the verdict of every region so far.](../../docs/days/12.jpg)

Each region has to hold a list of presents of fixed shapes, which may be rotated and flipped. Packing is hard in general, so two bounds come first, in constant time per region: if the presents need more cells than the region has, they cannot fit; if the region has a separate 3 × 3 box for every present, they fit without looking at their shapes.

Only the regions between the bounds are searched. The search places the presents one by one by backtracking, over every orientation and position, and places presents of the same shape in increasing order so their permutations are not tried twice. It is exponential, which is why it only runs when the bounds cannot decide. The second star comes without a second puzzle.

The panel draws the region being checked in large, with its presents one box each or as the search arranged them, and the two bounds as meters against their limits. Below, a lamp for every region turns green when the boxes fit, red when there are too many cells, and amber when the search settled it.
