# Day 9: Floor tiles

[Read the puzzle](https://adventofcode.com/2025/day/9)

![Part 2 at corner 89 of 160: the loop of red tiles with the best rectangle inside it, and the trend of the best area.](../../docs/days/09.jpg)

Every pair of red tiles is a candidate rectangle, both corners included. Part 1 tries
them all and keeps the largest: O(n²) for n red tiles.

Part 2 only accepts rectangles on or inside the loop the red tiles draw. Only their
coordinates matter, so the floor is compressed to the distinct coordinates and the gaps
between them. The loop is drawn on that small grid, the outside is flooded from the
border, and a prefix sum of the outside cells checks any rectangle in constant time. The
check only runs on rectangles larger than the best, and the whole search stays O(n²)
after an O(n²) setup on the compressed grid.

On the panel the loop is shaded in plan and each red tile in turn is the first corner,
marked by amber crosshairs. The best rectangle so far is outlined in amber; in part 2 the
largest one that beat it but left the loop flashes red. The trend plots the best area, and
the finale outlines the answer in green.
