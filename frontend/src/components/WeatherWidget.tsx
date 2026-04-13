import React from 'react';
import { Wind, Droplets, Thermometer, CloudRain } from 'lucide-react';
import { useWeather } from '../hooks/useWeather';

interface WeatherWidgetProps {
  lat: number;
  lng: number;
  compact?: boolean;
}

const WeatherWidget: React.FC<WeatherWidgetProps> = ({ lat, lng, compact = false }) => {
  const { weather, loading, getInfo } = useWeather(lat, lng);

  if (loading) {
    return (
      <div className={`weather-widget ${compact ? 'compact' : ''} loading`}>
        <div className="weather-skeleton" />
      </div>
    );
  }

  if (!weather) return null;

  const info = getInfo(weather.weathercode);

  if (compact) {
    return (
      <div className="weather-widget compact">
        <span className="ww-icon">{info.icon}</span>
        <span className="ww-temp">{weather.temperature}°C</span>
        <span className="ww-label">{info.label}</span>
      </div>
    );
  }

  return (
    <div className="weather-widget full">
      <div className="ww-header">
        <div className="ww-main">
          <span className="ww-big-icon">{info.icon}</span>
          <div>
            <div className="ww-big-temp">{weather.temperature}°C</div>
            <div className="ww-condition">{info.label}</div>
          </div>
        </div>
        <div className="ww-location">Junín, Perú</div>
      </div>

      <div className="ww-details">
        <div className="ww-detail-item">
          <Thermometer size={14} />
          <span>Sensación {weather.apparent_temperature}°C</span>
        </div>
        <div className="ww-detail-item">
          <Wind size={14} />
          <span>{weather.windspeed} km/h</span>
        </div>
        <div className="ww-detail-item">
          <Droplets size={14} />
          <span>Humedad {weather.humidity}%</span>
        </div>
        <div className="ww-detail-item">
          <CloudRain size={14} />
          <span>Prec. {weather.precipitation} mm</span>
        </div>
      </div>

      {weather.precipitation > 5 && (
        <div className="ww-alert">
          ⚠️ Lluvia significativa. Riesgo de inundación elevado.
        </div>
      )}
    </div>
  );
};

export default WeatherWidget;
