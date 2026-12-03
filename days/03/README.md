# Day 3: Battery banks

[Read the puzzle](https://adventofcode.com/2025/day/3)

![Part 2 at bank 25 of 40: the twelve batteries picked in the current bank, the joltage per bank, and the rack of every bank with its picks.](../../docs/days/03.jpg)

The batteries turned on in a bank read as a number, so the leftmost digit decides the
most. Part 1 picks two batteries greedily: the leftmost highest rating that still leaves
one battery after it, then the highest to its right. A bank of n batteries costs O(n).

Part 2 picks twelve the same way: each pick searches from just after the previous one up
to the last position that leaves room for the picks still to make. With k picks a bank
costs O(k · n).

In the scene the current bank is a row of cells, darker for a higher rating. Each pick
underlines its search window, scans it and lights the battery it takes in amber, while
the joltage fills in digit by digit. The rack keeps every bank with its picks, and in
the finale it widens to the whole run.
