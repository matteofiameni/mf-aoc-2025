# Day 10: Button panels

[Read the puzzle](https://adventofcode.com/2025/day/10)

![Part 2 at machine 17 of 24: joltage counters filled to their targets by the buttons wired to them, and presses per machine.](../../docs/days/10.jpg)

Pressing a button twice changes no light, so each button is pressed at most once. Part 1
tries every subset of buttons, keeps those whose presses leave exactly the lights of the
diagram on, and takes the smallest: O(2^b · b · l) for b buttons and l lights per machine.

Part 2 counts presses instead of toggling. Any plan splits into the buttons pressed an odd
number of times, which is one of the same subsets, plus twice another plan. So the targets
minus the effect of the subset must be even and not negative, and the rest is the same
problem with the targets halved. Halving reaches zero in about log2 of the largest joltage
levels, and a memo on the targets keeps the search small.

On the panel each machine has its own faceplate, with its buttons wired to the lamps or
counters they touch. The presses found replay one after the other: lamps toggle against
the marks of the diagram in part 1, bars rise to their target line in part 2, and they turn
green once the machine is set. The chart below adds the presses of every machine set.
