# Day 6: Column adder

[Read the puzzle](https://adventofcode.com/2025/day/6)

![Part 2 at problem 21 of 28: the sheet read by column, right to left, and the current problem worked out in the adder.](../../docs/days/06.jpg)

The rows are padded to the same width and the sheet is split into problems at the columns that are blank in every row, including the operator row. Part 1 reads one number per row of each problem and adds or multiplies them; the whole run is linear in the size of the sheet. Products outgrow 2^53, so results and the total are bigints.

Part 2 reads one number per column instead, top digit first, with the columns taken right to left. The order changes nothing for a sum or a product, so the only difference is how the digits are gathered.

The panel shows the sheet as a faceplate that scrolls to the current problem. The row or column being read lights up, an arrow gives the reading direction, and the adder below stacks the numbers, shows the result and keeps the grand total.
