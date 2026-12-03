# Day 4: Roll store

[Read the puzzle](https://adventofcode.com/2025/day/4)

![Part 2 at round 10 of 18: the floor with removed rolls as outlines, and the rolls removed in each round.](../../docs/days/04.jpg)

A forklift reaches a roll with fewer than four rolls in the eight cells around it. Part 1
counts the rolls around every cell in one pass, then reads the floor row by row and keeps
the reachable rolls. It runs in O(cells), with one step per row.

Part 2 removes every reachable roll in rounds until none is left within reach. Removing a
roll only lowers the counts of its neighbours, so after the first scan each round checks
just the cells around the rolls taken in the previous one, and the whole run stays
O(cells). The order inside a round does not matter: a reachable roll stays reachable as
others go.

In the scene the floor is seen from above. In part 1 a sweep runs along each row and
lights the reachable rolls in amber. In part 2 each round lights the rolls it takes,
which then leave an empty outline; in the finale they are shaded by the round that took
them and the rolls left stand out darkest. A trend counts the rolls found per row or per round.
