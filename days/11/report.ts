import { group } from "../../engine/hmi.ts";
import type { Reporter } from "../../engine/types.ts";
import { legs, routes } from "./legs.ts";
import type { Step } from "./solver.ts";

export const reporter: Reporter<Step> = (steps) => {
  const found = legs(steps);
  const grouped = routes(found);
  const legOf = steps.map(() => 0);
  found.forEach((leg, i) => legOf.fill(i, leg.start, leg.end));
  let total = 0n;
  let applied = 0;

  return (target) => {
    if (target < applied) {
      total = 0n;
      applied = 0;
    }
    for (; applied < target; applied++) {
      // A route counts once its last leg is over: the paths of a route are the product of its legs.
      const route = grouped.find((members) => found[members.at(-1)!]!.end === applied + 1);
      if (route) total += route.reduce((product, leg) => product * found[leg]!.result, 1n);
    }
    const latest = steps[target - 1];
    const done = target === steps.length && steps.length > 0;
    const current = latest ? found[legOf[target - 1]!]! : undefined;
    let detail = "No device counted yet";
    if (latest && current) {
      detail = `${latest.device} is reached by ${group(latest.paths)} ${latest.paths === 1n ? "path" : "paths"} from ${current.from}.`;
      if (target === current.end) detail += latest.device === current.to ? " The leg is over." : ` ${current.to} is out of reach.`;
    }
    return {
      progress: { label: "Devices", value: `${target} / ${steps.length}` },
      phase: done ? "Every leg counted" : latest ? `Leg ${latest.leg}: device ${latest.device}` : steps[0] ? `Counting from ${steps[0].device}` : "No devices",
      detail,
      heading: "Paths per leg · meter: leg explored",
      rows: [
        ...found.slice(0, 7).map((leg) => {
          const seen = Math.max(0, Math.min(target, leg.end) - leg.start);
          return {
            label: leg.name,
            value: target >= leg.end ? group(leg.result) : seen > 0 ? "counting" : "waiting",
            share: seen / (leg.end - leg.start),
            selected: !done && current === leg,
          };
        }),
        { label: "Total", value: group(total) },
      ],
    };
  };
};
