# mf-aoc-2025

Advent of Code 2025 solvers in TypeScript, recorded step by step and replayed on a 2D
synoptic panel.

Each solver is a generator: it yields its intermediate steps and returns the answer. Two
hosts run the same solver code. A command line discards the steps and prints the answer; a
static website records them and replays them on the flat display of a control room, which
can be paused, rewound and scrubbed. The website presents
[Advent of Code 2025](https://adventofcode.com/2025) as a synoptic of twelve process units,
one per day.

It is the companion of [mf-aoc-2026](https://github.com/matteofiameni/mf-aoc-2026), one
year behind on purpose: the same engine and player, drawn as an ISA-101 style HMI on a 2D
canvas instead of a 3D scene.

The goal is solvers whose execution can be inspected. Out of scope: benchmarking,
downloading inputs, and distributing puzzle texts or personal inputs.

![Overview of the website: twelve process units on a grey synoptic, joined by a process line, each with two star lamps.](docs/home.png)

## Requirements

- [Bun](https://bun.sh) 1.3 or later
- A browser with the Canvas 2D API

```sh
bun install
```

## Usage

| Command | Result |
| --- | --- |
| `bun run dev` | Serves the website on a local address |
| `bun run solve <day>` | Solves a day from `input/NN.txt`, for example `input/01.txt` |
| `bun run check` | Type check and tests |
| `bun run build` | Static website in `dist/` |

`solve` prints one line per part, with the time of a single run:

```text
Part 1: <answer>  (<time> ms)
Part 2: <answer>  (<time> ms)
```

Puzzle texts and inputs are not part of this repository, as
[requested by the author](https://adventofcode.com/about) of Advent of Code. Git ignores
`input/`. The website starts from a generated sample and accepts a pasted input.

## Solutions

Complexity refers to the solver, without recording.

| Day | Unit | Approach | Complexity |
| --- | --- | --- | --- |
| [1](days/01) | Dial lock | Addition modulo 100; part 2 counts zeros with a division instead of walking the clicks | O(n) for n rotations |
| [2](days/02) | ID checker | Repeated IDs generated as block × multiplier (6464 = 64 × 101), never scanned | O(d² + k) per range, for d digits and k invalid IDs |
| [3](days/03) | Battery banks | Greedy: the leftmost highest digit that leaves room for the rest | O(k·m) per bank of m batteries, for k picks |
| [4](days/04) | Roll store | Neighbour counts; part 2 peels reachable rolls in rounds, rechecking only the neighbours of removed rolls | O(c) for c cells |
| [5](days/05) | Freshness check | Merge the ranges, then binary search; part 2 sums the merged lengths | O(r log r + q log r) for r ranges and q IDs |
| [6](days/06) | Column adder | Blocks split on blank columns; part 2 reads the block by column; bigint results | O(c) for c characters |
| [7](days/07) | Beam splitters | Row-by-row sweep of path counts per column; part 2 sums them as bigints | O(r·w) for r rows of width w |
| [8](days/08) | Cable runs | All pairs sorted by distance, then union-find (Kruskal) | O(n² log n) for n boxes |
| [9](days/09) | Floor tiles | All pairs of corners; part 2 compresses coordinates, floods the outside and checks each rectangle with a prefix sum | O(n²) for n tiles |
| [10](days/10) | Button panels | Part 1 tries every subset of buttons; part 2 recurses on parity: odd presses form a subset, the rest is the same problem halved | O(2ᵇ) per machine for part 1; part 2 memoized over halved targets |
| [11](days/11) | Signal paths | Path counts in topological order; part 2 multiplies the three legs of each order of dac and fft | O(v + e) per leg |
| [12](days/12) | Packing bay | Two bounds settle a region (too many cells, or room for every bounding box); backtracking only for the rest | O(r) for r regions when the bounds decide |

## Preview

Each day's run on its generated sample, paused about halfway through, with no download needed.
Select an image to read how the day is solved.

<table>
<tr>
<td width="50%"><a href="days/01"><img src="docs/days/01.jpg" alt="Day 1, Dial lock. Part 1 at rotation 103 of 156: the dial faceplate, counters of stops and clicks on 0, and a trend of where the dial stopped."></a><br><a href="days/01">1. Dial lock</a></td>
<td width="50%"><a href="days/02"><img src="docs/days/02.jpg" alt="Day 2, ID checker. Part 2 at range 21 of 30: the range being swept, the sum so far, invalid IDs per range, and the invalid IDs found drawn as repeated blocks."></a><br><a href="days/02">2. ID checker</a></td>
</tr>
<tr>
<td width="50%"><a href="days/03"><img src="docs/days/03.jpg" alt="Day 3, Battery banks. Part 2 at bank 25 of 40: the twelve batteries picked in the current bank, the joltage per bank, and the rack of every bank with its picks."></a><br><a href="days/03">3. Battery banks</a></td>
<td width="50%"><a href="days/04"><img src="docs/days/04.jpg" alt="Day 4, Roll store. Part 2 at round 10 of 18: the floor with removed rolls as outlines, and the rolls removed in each round."></a><br><a href="days/04">4. Roll store</a></td>
</tr>
<tr>
<td width="50%"><a href="days/05"><img src="docs/days/05.jpg" alt="Day 5, Freshness check. Part 1 at ID 37 of 49: the merged ranges on a rank scale with the binary search, the ladder of ranges, and fresh and spoiled counts."></a><br><a href="days/05">5. Freshness check</a></td>
<td width="50%"><a href="days/06"><img src="docs/days/06.jpg" alt="Day 6, Column adder. Part 2 at problem 21 of 28: the sheet read by column, right to left, and the current problem worked out in the adder."></a><br><a href="days/06">6. Column adder</a></td>
</tr>
<tr>
<td width="50%"><a href="days/07"><img src="docs/days/07.jpg" alt="Day 7, Beam splitters. Part 2 at row 25 of 40: the beam through the splitters, timelines per column on a log scale, and splitters hit per row."></a><br><a href="days/07">7. Beam splitters</a></td>
<td width="50%"><a href="days/08"><img src="docs/days/08.jpg" alt="Day 8, Cable runs. Part 1 at pair 660 of 1000: boxes on the plan joined into circuits by cables, and the trend of circuits left."></a><br><a href="days/08">8. Cable runs</a></td>
</tr>
<tr>
<td width="50%"><a href="days/09"><img src="docs/days/09.jpg" alt="Day 9, Floor tiles. Part 2 at corner 89 of 160: the loop of red tiles with the best rectangle inside it, and the trend of the best area."></a><br><a href="days/09">9. Floor tiles</a></td>
<td width="50%"><a href="days/10"><img src="docs/days/10.jpg" alt="Day 10, Button panels. Part 2 at machine 17 of 24: joltage counters filled to their targets by the buttons wired to them, and presses per machine."></a><br><a href="days/10">10. Button panels</a></td>
</tr>
<tr>
<td width="50%"><a href="days/11"><img src="docs/days/11.jpg" alt="Day 11, Signal paths. Part 2 on the leg from svr to fft: the device graph by level, with the path counts of each leg."></a><br><a href="days/11">11. Signal paths</a></td>
<td width="50%"><a href="days/12"><img src="docs/days/12.jpg" alt="Day 12, Packing bay. Part 1 at region 35 of 40: the presents searched into the region, the two bounds, and the verdict of every region so far."></a><br><a href="days/12">12. Packing bay</a></td>
</tr>
</table>

## Architecture

There is no backend. The command line is a Bun process that reads one file. The website is
a set of static files that runs on the browser's main thread, with hash routes and no
server rewrites. It has no runtime dependencies.

```mermaid
flowchart LR
  accTitle: Runtime flow of a day
  accDescr: Both hosts parse raw input and run the solver generator. The command line discards the steps and prints the answer. The website records steps and answer, then a cursor selects what the report and the scene show.
  F[input/NN.txt] -->|read by the command line| P[Day.parse]
  W[Sample or pasted text] -->|read by the website| P
  P -->|typed input| G[Solver generator]
  G -->|solve: steps discarded| T[Terminal]
  G -->|record: steps kept| R[Steps and answer]
  R --> V[Reporter: live table]
  R --> S[Scene: 2D canvas]
  C[Cursor: playback or seek] -->|whole step| V
  C -->|fractional position| S
```

Both hosts share everything from `parse` to the solver and differ only in what they do
with the yielded steps. The website also calls `solve` once after recording, to time the
solver without the cost of storing steps.

Dependencies point one way, from the hosts to the days to the engine:

| Path | Responsibility | Depends on |
| --- | --- | --- |
| `engine/types.ts`, `engine/run.ts` | Contracts, and the two ways to run a solver | Nothing |
| `engine/hmi.ts` | Panel palette and Canvas 2D helpers | Nothing |
| `engine/random.ts` | Seeded random numbers | Nothing |
| `cli/solve.ts` | Command line host | `days`, `engine` |
| `days/NN` | Parser, solver, sample, report, scene and tests of a day | `engine` |
| `days/index.ts` | Registry: the only list of solved days | `days/NN` |
| `site` | Website host: synoptic overview and day player | `days`, `engine` |

### Contracts

[`engine/types.ts`](engine/types.ts) defines the boundary between a day and its hosts.

- **`Solver`** yields steps and returns the answer. It must not mutate its input, which is
  shared between runs, and does not import rendering code.
- **`Reporter`** binds to a recorded run and describes it after any number of steps, as rows
  that the player lays out without knowing the puzzle.
- **`Scene`** mounts a `Stage` whose `frame(cursor)` draws the run at that position, and
  nothing else.
- **`Day`** groups these with a parser, a seeded sample and the stars earned.

### Design decisions

| Decision | Instead of | Reason | Accepted cost |
| --- | --- | --- | --- |
| Engine and player copied from mf-aoc-2026 | A shared package | Each year stays a self-contained repository | Fixes must be applied twice |
| Canvas 2D scenes | WebGL, or SVG per scene | Thousands of marks per frame with no dependency; redrawing everything keeps the cursor rule simple | Scenes redraw the whole panel on each frame |
| SVG overview | A canvas | Twelve units with links, focus and text that scales with the window | None at this size |
| ISA-101 palette | The night palette of 2026 | Grey for normal states makes the colored ones stand out, as on a control room display | Fewer colors for each scene to work with |
| Solvers are generators | Callbacks, or a second solver written for the animation | One implementation; the host decides whether to keep the steps | Generator overhead in every measured time |
| State derived from a cursor | Animations advanced frame by frame | Play, rewind and seek share one path | Scenes precompute cumulative state when they start |

### Quality attributes

| Attribute | How it is achieved | How it is checked |
| --- | --- | --- |
| Correctness | Each answer was checked against a second, independent method before submission | Tests per day; `bun run solve` on your own input |
| Determinism | Samples come from a seeded generator | Day tests assert the sample answers; registry tests compare `solve` and `record` |
| Privacy | A pasted input stays in page memory; the code has no network or storage calls | Search the bundle, as shown below |
| Input safety | Report text is escaped before it reaches the DOM; parse errors leave the previous run on screen | Parser tests; the rest by review |
| Accessibility | Reduced motion, keyboard access to every running unit, focus moved on navigation, state never shown by color alone | By hand |
| Type safety | Strict compiler options, see [`tsconfig.json`](tsconfig.json) | `bun run check` |

The privacy check prints `0` when the bundle holds none of these calls:

```sh
bun run build
grep -cE 'fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie' dist/*.js
```

### Player

The player shows the goal, the current phase, the live table and the measured solver time
next to the panel. Seeking moves the cursor; everything on screen follows from it. The
[preview](#preview) shows it on every day.

## Limitations

- The engine sets no limit on the number of steps, and nothing can be cancelled: a very
  large input blocks the tab.
- Solver time is one run on a warm engine, rounded by the browser. It is an indication, not
  a benchmark, and is not comparable with the command line.
- Pages fit one screen and never scroll, so text size follows the window and ignores the
  browser's font size setting.
- The packing search of day 12 is exponential. It only runs on regions that the two bounds
  cannot settle, which in practice means small ones.
- Scenes and pages have no automated tests.

## Development

To add or change a day:

1. Create `days/NN` and export a `Day`.
2. Register it in `days/index.ts`. The synoptic, the routes and the command line read it
   there.
3. Run `bun run check`.

Tests use made-up data, so they need no puzzle input. Each day tests its own parser, solver
and report; [`days/index.test.ts`](days/index.test.ts) checks that every registered day has
its own unit, one goal per part, and a sample on which `solve` and `record` agree.

`dist/` uses relative URLs and must be served over HTTP. It includes the license notices of
the code and the fonts.

## Maintainer

[Matteo Fiameni](https://matteofiameni.com). Report problems through the repository's
issues.

Designed and directed by Matteo Fiameni. The code was developed with AI agents.

## License

[MIT](LICENSE) © 2025 Matteo Fiameni. The fonts are
[IBM Plex](https://github.com/IBM/plex), under the
[SIL Open Font License](site/fonts/OFL-LICENSE.txt).
