import { useState, useEffect } from 'react';
import type { WeatherData } from '../types';

const WMO_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: 'Despejado', icon: '☀️' },
  1: { label: 'Mayormente despejado', icon: '🌤️' },
  2: { label: 'Parcialmente nublado', icon: '⛅' },
  3: { label: 'Nublado', icon: '☁️' },
  45: { label: 'Neblina', icon: '🌫️' },
  48: { label: 'Neblina helada', icon: '🌫️' },
  51: { label: 'Llovizna ligera', icon: '🌦️' },
  53: { label: 'Llovizna moderada', icon: '🌦️' },
  55: { label: 'Llovizna intensa', icon: '🌧️' },
  61: { label: 'Lluvia ligera', icon: '🌧️' },
  63: { label: 'Lluvia moderada', icon: '🌧️' },
  65: { label: 'Lluvia intensa', icon: '🌧️' },
  71: { label: 'Nevada ligera', icon: '🌨️' },
  73: { label: 'Nevada moderada', icon: '❄️' },
  75: { label: 'Nevada intensa', icon: '❄️' },
  80: { label: 'Chubascos', icon: '⛈️' },
  81: { label: 'Chubascos moderate', icon: '⛈️' },
  95: { label: 'Tormenta', icon: '⛈️' },
  99: { label: 'Tormenta con granizo', icon: '🌩️' },
};

export function useWeather(lat: number, lng: number) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch_weather = async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,precipitation,weathercode,windspeed_10m,relative_humidity_2m&timezone=America%2FLima`;
        const res = await fetch(url);
        const data = await res.json();
        const c = data.current;
        setWeather({
          temperature: Math.round(c.temperature_2m),
          windspeed: Math.round(c.windspeed_10m),
          weathercode: c.weathercode,
          apparent_temperature: Math.round(c.apparent_temperature),
          precipitation: c.precipitation,
          humidity: c.relative_humidity_2m,
        });
      } catch (e) {
        console.error('Error fetching weather:', e);
      } finally {
        setLoading(false);
      }
    };

    fetch_weather();
    const interval = setInterval(fetch_weather, 5 * 60 * 1000); // every 5 min
    return () => clearInterval(interval);
  }, [lat, lng]);

  const getInfo = (code: number) => WMO_CODES[code] ?? { label: 'Desconocido', icon: '🌡️' };

  return { weather, loading, getInfo };
}

export { WMO_CODES };
