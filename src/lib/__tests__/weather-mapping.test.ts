import { describe, expect, it } from "vitest";
import { composeWeather } from "../weather-mapping";

describe("composeWeather", () => {
  it("turns mood 1 into a dark, stormy scene", () => {
    const w = composeWeather({ moodScore: 1, energy: 2 });
    expect(w.condition).toBe("storm");
    expect(w.sun).toBe(0);
    expect(w.clouds).toBeGreaterThanOrEqual(0.9);
    expect(w.rain).toBeGreaterThan(0.5);
  });

  it("turns mood 5 into a bright clear scene", () => {
    const w = composeWeather({ moodScore: 5, energy: 4 });
    expect(w.condition).toBe("clear");
    expect(w.sun).toBe(1);
    expect(w.rain).toBe(0);
  });

  it("produces partly cloudy for a neutral day", () => {
    const w = composeWeather({ moodScore: 3, energy: 3 });
    expect(["partly", "sunny"]).toContain(w.condition);
    expect(w.sun).toBeGreaterThan(0.2);
  });

  it("intensifies low mood with anxiety tags", () => {
    const base = composeWeather({ moodScore: 2, energy: 3, tags: [] });
    const anxious = composeWeather({ moodScore: 2, energy: 3, tags: ["anxious"] });
    expect(anxious.storm).toBeGreaterThan(base.storm);
    expect(anxious.wind).toBeGreaterThan(base.wind);
  });

  it("adds fog when lonely", () => {
    const w = composeWeather({ moodScore: 3, energy: 3, tags: ["lonely"] });
    expect(w.fog).toBeGreaterThan(0.2);
    expect(w.temperature).toBeLessThan(14);
  });

  it("gifts a rainbow on grateful highs", () => {
    const w = composeWeather({ moodScore: 5, energy: 4, tags: ["grateful"] });
    expect(w.rainbow).toBe(true);
  });

  it("contains label + description", () => {
    const w = composeWeather({ moodScore: 4, energy: 4, tags: ["happy"] });
    expect(w.label.length).toBeGreaterThan(0);
    expect(w.description.length).toBeGreaterThan(0);
  });

  it("dims the scene when drained despite being okay", () => {
    const ok = composeWeather({ moodScore: 3, energy: 3 });
    const drained = composeWeather({ moodScore: 3, energy: 1 });
    expect(drained.fog).toBeGreaterThan(ok.fog);
  });

  it("rejects out-of-range input", () => {
    expect(() => composeWeather({ moodScore: 9, energy: 3 })).toThrow();
  });

  it("deduplicates tags", () => {
    const w = composeWeather({ moodScore: 5, energy: 4, tags: ["happy", "happy"] });
    expect(w.rainbow).toBe(false); // happy alone doesn't rainbow
    expect(w.sun).toBe(1);
  });
});