# Day 7: Beam splitters

[Read the puzzle](https://adventofcode.com/2025/day/7)

![Part 2 at row 25 of 40: the beam through the splitters, timelines per column on a log scale, and splitters hit per row.](../../docs/days/07.jpg)

The beams fall one row at a time, so a row only needs to know which columns the row above left lit. A splitter in a lit column sends the beam to its left and right neighbours, and beams that land in the same column merge. Part 1 counts the splitters hit on the way down, in one pass over the grid: O(rows × columns).

Part 2 keeps, for each column, the number of distinct paths that reach it. A splitter passes its count to both sides and counts that meet add up, so the answer is the sum of the counts that leave the last row. The same pass solves it; the counts grow like 2^rows, so they are bigints.

The panel draws the manifold with the beams falling row by row: splitters light up when a beam hits them, and those no beam reaches stay grey. Below the grid a bar per column shows the timelines that reach it, on a logarithmic scale, and the finale confirms the counts that leave the manifold.
