import { plumbers } from "@/data/plumbers";
import { allStateAbbrs, getStateName } from "@/components/utils/location";

export const usStates = allStateAbbrs.map(getStateName);

export const stateHref = (state: string) => `/states/${state.toLowerCase().replace(/\s/g, "-")}`;

/** States that currently have listed companies, most companies first. */
export const topStates = Object.entries(
  plumbers.reduce<Record<string, number>>((acc, plumber) => {
    if (plumber.state) acc[plumber.state] = (acc[plumber.state] ?? 0) + 1;
    return acc;
  }, {})
)
  .map(([abbr, count]) => ({ name: getStateName(abbr), count }))
  .filter((state) => state.name)
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
