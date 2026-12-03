# Day 1: Dial lock

[Read the puzzle](https://adventofcode.com/2025/day/1)

![Part 1 at rotation 103 of 156: the dial faceplate, counters of stops and clicks on 0, and a trend of where the dial stopped.](../../docs/days/01.jpg)

The dial has 100 positions, so a rotation is an addition modulo 100. Part 1 follows the
rotations and counts the ones that stop on 0. Runs in O(n) for n rotations.

Part 2 counts every click that reaches 0 without walking the clicks. Turning right from p
by k clicks reaches 0 `floor((p + k) / 100)` times. Turning left, the first 0 comes after
p clicks, or after a full turn when p is 0, and then once every 100 clicks. Runs in O(n),
however long the rotations.

On the panel the pointer turns through every click of a rotation, flashing red as it
crosses 0. The trend below plots where the dial stopped: filled markers are stops on 0,
outlined markers are rotations that passed 0 on the way. The finale widens the trend to
the whole run.
