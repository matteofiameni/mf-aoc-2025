# Day 8: Cable runs

[Read the puzzle](https://adventofcode.com/2025/day/8)

![Part 1 at pair 660 of 1000: boxes on the plan joined into circuits by cables, and the trend of circuits left.](../../docs/days/08.jpg)

Every pair of boxes is sorted by squared distance, which keeps the order without square
roots. A union-find with path halving and union by size joins the circuits of each pair,
closest first, and tells when two boxes already share a circuit. Part 1 strings the
thousand closest pairs and multiplies the three largest circuits. Sorting the pairs
dominates: O(n² log n) for n boxes.

Part 2 keeps going until one circuit holds every box and multiplies the X of the two
boxes on the last cable. The pairs are already sorted, so the extra work is near linear
in the pairs tried.

On the panel the boxes are seen from above, X across and Y up. A new cable reaches out in
amber and lights the circuit it extends; a pair already on one circuit flashes red and
adds no cable. The trend plots the circuits left. The finale marks the three largest
circuits, or the last cable when a single circuit remains.
