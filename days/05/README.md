# Day 5: Freshness check

[Read the puzzle](https://adventofcode.com/2025/day/5)

![Part 1 at ID 37 of 49: the merged ranges on a rank scale with the binary search, the ladder of ranges, and fresh and spoiled counts.](../../docs/days/05.jpg)

The fresh ranges are sorted by their first ID and merged where they overlap or touch, in O(r log r) for r ranges. Part 1 then checks each available ID with a binary search over the merged ranges, in O(log r) per ID.

Part 2 needs no ID at all: the merged ranges are disjoint, so the answer is the sum of their lengths, in O(r) after the merge.

IDs run to fifteen digits, so the panel puts the merged ranges on a rank scale, each with the same width, and a ladder below it lists their true first and last IDs. In part 1 an amber bracket shows the binary search narrowing, and every checked ID stays on the scale, green above it when fresh and red below it when spoiled. In part 2 the ranges fill one at a time and a counter adds up their lengths.
