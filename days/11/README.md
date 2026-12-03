# Day 11: Signal paths

[Read the puzzle](https://adventofcode.com/2025/day/11)

![Part 2 on the leg from svr to fft: the device graph by level, with the path counts of each leg.](../../docs/days/11.jpg)

Part 1 counts the paths from `you` to `out`. The rack has no loops, so a depth-first search sorts the devices along the flow, and each device in that order adds its count of paths to its outputs: the count at `out` is the answer, in time linear in devices and links. Counts are big integers, since they outgrow 64 bits on large racks.

Part 2 counts the paths from `svr` to `out` that pass through both `dac` and `fft`. Such a path is three legs, and its count is the product of the counts of the legs. Both orders are tried; in an acyclic rack at most one of them has paths, and the other stops at the first leg with none.

The panel draws the rack as a block diagram with one column per level, the longest path from the source. Counted devices turn dark and show their count, the device being counted hands it on in amber, and when a leg ends its paths light up in green. The readouts show each leg of the route and their product.
