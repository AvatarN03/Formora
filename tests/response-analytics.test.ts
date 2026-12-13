import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildActivityChart,
  buildActivitySeries,
  getPaginationItems,
  getResponseColumns,
  getResponseInsights,
  mergeHistoricalResponseColumns,
} from "../lib/response-analytics.ts";

describe("getResponseInsights", () => {
  it("preserves full choice distribution beyond 5 options and calculates percentages", () => {
    const columns = getResponseColumns(
      JSON.stringify([
        {
          id: "choice",
          type: "Select",
          extraAttributes: {
            label: "Favorite color",
            options: ["Red", "Blue", "Green", "Yellow", "Purple", "Orange"],
          },
        },
        {
          id: "rating",
          type: "RatingField",
          extraAttributes: { label: "Score", maxRating: "5" },
        },
        {
          id: "notes",
          type: "TextArea",
          extraAttributes: { label: "Notes" },
        },
      ]),
    );

    const responses = [
      { choice: "Red", rating: "5", notes: "Fast and clean" },
      { choice: "Red", rating: "4", notes: "Great UI" },
      { choice: "Blue", rating: "5" },
    ];

    const [choice, rating, notes] = getResponseInsights(columns, responses);

    assert.equal(choice.distribution.length, 6);
    assert.equal(choice.distribution[0]?.label, "Red");
    assert.equal(choice.distribution[0]?.count, 2);
    assert.equal(choice.distribution[0]?.percent, 67);

    assert.equal(rating.average?.toFixed(1), "4.7");
    assert.equal(rating.range, "4 – 5");
    assert.equal(rating.distribution.length, 5);
    assert.equal(rating.distribution[0]?.label, "5");
    assert.equal(rating.distribution[0]?.count, 2);

    assert.equal(notes.answered, 2);
    assert.equal(notes.answerRate, 67);
    assert.deepEqual(notes.recentSamples, ["Fast and clean", "Great UI"]);
  });

  it("preserves historical response columns for removed fields", () => {
    const activeColumns = getResponseColumns(
      JSON.stringify([
        { id: "current", type: "TextField", extraAttributes: { label: "Current" } },
      ]),
    );
    const merged = mergeHistoricalResponseColumns(activeColumns, [
      { current: "Yes", legacy_id: "Old answer" },
    ]);

    assert.equal(merged.length, 2);
    assert.equal(merged[0]?.id, "current");
    assert.equal(merged[1]?.id, "legacy_id");
    assert.match(merged[1]?.label ?? "", /^Archived field/);
  });
});

describe("buildActivitySeries", () => {
  it("aggregates daily submissions across a 14-day UTC window", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    const series = buildActivitySeries(
      [
        new Date("2026-12-13T08:00:00Z"),
        new Date("2026-12-13T09:00:00Z"),
        new Date("2026-12-11T12:00:00Z"),
      ],
      14,
      now,
    );

    assert.equal(series.length, 14);
    assert.equal(series[13]?.dateKey, "2026-12-13");
    assert.equal(series[13]?.count, 2);
    assert.equal(series[11]?.dateKey, "2026-12-11");
    assert.equal(series[11]?.count, 1);
  });
});

describe("buildActivityChart", () => {
  const now = new Date("2026-12-13T10:00:00Z");
  const sampleDates = [
    new Date("2026-12-13T08:00:00Z"),
    new Date("2026-12-10T09:00:00Z"),
    new Date("2026-11-20T12:00:00Z"),
    new Date("2026-11-05T12:00:00Z"),
  ];

  it("shows 7 daily bars for 7d and 5 weekly bars for 30d", () => {
    const seven = buildActivityChart(sampleDates, { preset: "7d", now, useUtc: true });
    assert.equal(seven.granularity, "day");
    assert.equal(seven.buckets.length, 7);
    assert.equal(seven.total, 2);

    const thirty = buildActivityChart(sampleDates, { preset: "30d", now, useUtc: true });
    assert.equal(thirty.granularity, "week");
    assert.equal(thirty.buckets.length, 5);
    assert.equal(thirty.total, 3);
  });

  it("supports this_month, last_month, and custom ranges with adaptive granularity", () => {
    const thisMonth = buildActivityChart(sampleDates, {
      preset: "this_month",
      now,
      useUtc: true,
    });
    assert.equal(thisMonth.granularity, "day");
    assert.equal(thisMonth.buckets.length, 13);
    assert.equal(thisMonth.total, 2);

    const lastMonth = buildActivityChart(sampleDates, {
      preset: "last_month",
      now,
      useUtc: true,
    });
    assert.equal(lastMonth.granularity, "week");
    assert.equal(lastMonth.buckets.length, 5);
    assert.equal(lastMonth.total, 2);

    const customDaily = buildActivityChart(sampleDates, {
      preset: "custom",
      customFrom: new Date("2026-12-10T00:00:00Z"),
      customTo: new Date("2026-12-13T00:00:00Z"),
      now,
      useUtc: true,
    });
    assert.equal(customDaily.granularity, "day");
    assert.equal(customDaily.buckets.length, 4);
    assert.equal(customDaily.total, 2);
  });
});

describe("getPaginationItems", () => {
  it("truncates large page counts with ellipses", () => {
    assert.deepEqual(getPaginationItems(1, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(getPaginationItems(6, 12), [
      1,
      "ellipsis",
      5,
      6,
      7,
      "ellipsis",
      12,
    ]);
  });
});
