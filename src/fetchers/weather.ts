import { config } from "../config.ts";
import { fetchJson } from "../utils/fetch.ts";
import { getWeatherDescription } from "../utils/weather-codes.ts";

/** The parts of Open-Meteo's forecast we ask for. Hourly arrays start at 00:00 local time. */
export type OpenMeteoForecast = {
  daily: {
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    sunrise: string[];
    sunset: string[];
  };
  hourly: { temperature_2m: number[]; precipitation_probability: number[]; weather_code: number[] };
};

/** Three hours of the day, from `fromHour` (local time). */
export type WeatherBlock = { fromHour: number; temperature: number; rainChance: number; description: string };

export type Weather = {
  description: string;
  high: number;
  low: number;
  rainTotal: number;
  rainChance: number;
  windMax: number;
  sunrise: string;
  sunset: string;
  blocks: WeatherBlock[];
};

/** Today's forecast for the configured location. */
export async function fetchWeather(): Promise<Weather> {
  const { latitude, longitude, timeZone } = config.location;
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: timeZone,
    forecast_days: "1",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max," +
      "wind_speed_10m_max,sunrise,sunset",
    hourly: "temperature_2m,precipitation_probability,weather_code",
  });
  return summariseWeather(await fetchJson<OpenMeteoForecast>(`https://api.open-meteo.com/v1/forecast?${params}`));
}

/**
 * The day's figures, plus 3-hour blocks from 06:00 to midnight so the skill can say when rain
 * is likely. Each block shows its average temperature, its highest rain chance, and its worst
 * weather (higher WMO codes are worse).
 */
export function summariseWeather({ daily, hourly }: OpenMeteoForecast): Weather {
  const blocks: WeatherBlock[] = [];
  for (let fromHour = 6; fromHour < 24; fromHour += 3) {
    const hours = [fromHour, fromHour + 1, fromHour + 2];
    blocks.push({
      fromHour,
      temperature: Math.round(hours.reduce((sum, hour) => sum + hourly.temperature_2m[hour], 0) / hours.length),
      rainChance: Math.max(...hours.map((hour) => hourly.precipitation_probability[hour])),
      description: getWeatherDescription(Math.max(...hours.map((hour) => hourly.weather_code[hour]))),
    });
  }
  return {
    description: getWeatherDescription(daily.weather_code[0]),
    high: Math.round(daily.temperature_2m_max[0]),
    low: Math.round(daily.temperature_2m_min[0]),
    rainTotal: daily.precipitation_sum[0],
    rainChance: daily.precipitation_probability_max[0],
    windMax: Math.round(daily.wind_speed_10m_max[0]),
    sunrise: daily.sunrise[0].slice(11, 16),
    sunset: daily.sunset[0].slice(11, 16),
    blocks,
  };
}
