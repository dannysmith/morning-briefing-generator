import { expect, test } from "bun:test";
import { summariseWeather, type OpenMeteoForecast } from "../src/fetchers/weather.ts";

test("summariseWeather gives the day's figures and 3-hour blocks from 06:00", () => {
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  const forecast: OpenMeteoForecast = {
    daily: {
      weather_code: [61],
      temperature_2m_max: [10.4],
      temperature_2m_min: [3.6],
      precipitation_sum: [2.1],
      precipitation_probability_max: [80],
      wind_speed_10m_max: [24.4],
      sunrise: ["2026-12-19T08:03"],
      sunset: ["2026-12-19T15:53"],
    },
    hourly: {
      temperature_2m: hours.map((hour) => hour / 2),
      precipitation_probability: hours.map((hour) => (hour === 13 ? 80 : 10)),
      weather_code: hours.map((hour) => (hour === 14 ? 61 : 3)),
    },
  };

  const weather = summariseWeather(forecast);
  expect(weather).toMatchObject({ description: "Slight rain", high: 10, low: 4, sunrise: "08:03", sunset: "15:53" });
  expect(weather.blocks.map((block) => block.fromHour)).toEqual([6, 9, 12, 15, 18, 21]);
  expect(weather.blocks[0]).toEqual({ fromHour: 6, temperature: 4, rainChance: 10, description: "Overcast" });
  expect(weather.blocks[2]).toEqual({ fromHour: 12, temperature: 7, rainChance: 80, description: "Slight rain" });
});
