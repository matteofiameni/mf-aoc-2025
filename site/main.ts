import { days } from "../days/index.ts";
import { dayPage } from "./day.ts";
import { homePage } from "./home.ts";
import { units } from "./units.ts";

const app = document.querySelector<HTMLElement>("#app")!;
let leave = () => {};
let first = true;

function route() {
  leave();
  leave = () => {};
  const number = Number(location.hash.match(/^#day-(\d+)$/)?.[1]);
  const day = days.find((d) => d.number === number);
  document.title = day ? `Day ${day.number}, ${units[day.number - 1]}` : "Control room 2025, Advent of Code 2025";
  leave = day ? dayPage(app, day) : homePage(app, days);
  // Keyboard and screen reader users start at the new page's heading.
  const heading = app.querySelector<HTMLElement>("h1");
  heading?.setAttribute("tabindex", "-1");
  if (!first) heading?.focus({ preventScroll: true });
  first = false;
}

addEventListener("hashchange", route);
route();
