# Day 2: ID checker

[Read the puzzle](https://adventofcode.com/2025/day/2)

![Part 2 at range 21 of 30: the range being swept, the sum so far, invalid IDs per range, and the invalid IDs found drawn as repeated blocks.](../../docs/days/02.jpg)

An ID made of a block of `s` digits repeated `k` times is the block times a multiplier
like `101` or `1001001`. Part 1 takes `k = 2`: for each even ID length in the range the
solver divides the range ends by the multiplier and lists the blocks in between, so a
range costs time in proportion to the invalid IDs it holds, not to its width.

Part 2 takes every `k` from 2 to the ID length that divides it. An ID such as `222222`
splits three ways, so a set keeps each ID once. The step also records the shortest block
of each ID, which tells how many times it repeats.

In the scene a sweep runs along each range and marks its invalid IDs on a number line.
Each ID is listed split into its blocks, `[64][64]`, with its repetitions, and a
totalizer adds them up. The bars below count the invalid IDs of each range checked, and
the finale lists the largest invalid IDs of the run, the ones that weigh most in the sum.
