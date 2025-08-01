import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
const API_KEY = process.env.REACT_APP_WEATHER_API_KEY;

  const [location, setLocation] = useState({
    lat: 28.6139,
    lon: 77.2090,
    name: 'Delhi'
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unit, setUnit] = useState('metric');

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);

        const currentResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${location.lat}&lon=${location.lon}&appid=${API_KEY}&units=${unit}`
        );
        const currentData = await currentResponse.json();
        if (!currentResponse.ok) throw new Error(currentData.message);

        const forecastResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${location.lat}&lon=${location.lon}&appid=${API_KEY}&units=${unit}`
        );
        const forecastData = await forecastResponse.json();
        if (!forecastResponse.ok) throw new Error(forecastData.message);

        setWeatherData({ current: currentData, forecast: forecastData });
        setError(null);
      } catch (err) {
        setError(err.message);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [location, unit,API_KEY]);

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            name: 'Current Location'
          });
        },
        (err) => {
          console.error(err);
        }
      );
    }
  };

  const searchCity = async () => {
    if (!searchQuery.trim()) return;
    try {
      const geoResponse = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${searchQuery}&limit=1&appid=${API_KEY}`
      );
      const geoData = await geoResponse.json();
      if (geoData.length === 0) throw new Error('City not found');
      const city = geoData[0];
      setLocation({
        lat: city.lat,
        lon: city.lon,
        name: city.name
      });
      setSearchQuery('');
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  const getHourlyForecast = () => {
    if (!weatherData?.forecast) return [];
    return weatherData.forecast.list.slice(0, 8);
  };

  const getDailyForecast = () => {
    if (!weatherData?.forecast) return [];
    const daily = {};
    weatherData.forecast.list.forEach(item => {
      const date = new Date(item.dt * 1000).toLocaleDateString();
      if (!daily[date]) {
        daily[date] = {
          temp_min: item.main.temp_min,
          temp_max: item.main.temp_max,
          icon: item.weather[0].icon,
          description: item.weather[0].description,
          date
        };
      } else {
        if (item.main.temp_min < daily[date].temp_min)
          daily[date].temp_min = item.main.temp_min;
        if (item.main.temp_max > daily[date].temp_max)
          daily[date].temp_max = item.main.temp_max;
      }
    });
    return Object.values(daily).slice(0, 10);
  };

  const getWeatherIcon = (iconCode) => {
    return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  };

  const getUnitSymbol = () => {
    return unit === 'metric' ? '°C' : '°F';
  };

  return (
    <div className="app-wrapper">
    <div className="app-container">
      <header className="header">
        <h1>Daily Forecast🌞⛅</h1>
        <div className="header-controls">
          <button onClick={getCurrentLocation}>Use My Location</button>
          <div className="unit-toggle">
            <button
              onClick={() => setUnit('metric')}
              className={unit === 'metric' ? 'active' : ''}
            >
              °C
            </button>
            <button
              onClick={() => setUnit('imperial')}
              className={unit === 'imperial' ? 'active' : ''}
            >
              °F
            </button>
          </div>
        </div>

        <div className='search-bar' style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search city or country"
            style={{
              padding: '0.5rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
              flex: '1'
            }}
          />
          <button className="search-button" onClick={searchCity}>Search</button>
        </div>
      </header>

      {loading ? (
        <div className="loader"></div>
      ) : error ? (
        <div className="error">Error: {error}</div>
      ) : weatherData ? (
        <>
          <section className="current-weather">
            <div className="current-header">
              <div>
                <h2>{location.name || `${weatherData.current.name}, ${weatherData.current.sys.country}`}</h2>
                <p className="date">
                  {new Date(weatherData.current.dt * 1000).toLocaleDateString('en-US', {
                    weekday: 'long', month: 'short', day: 'numeric'
                  })}
                </p>
              </div>
              <img src={getWeatherIcon(weatherData.current.weather[0].icon)} alt="icon" />
            </div>
            <div className="temp-details">
              <span className="temperature">{Math.round(weatherData.current.main.temp)}{getUnitSymbol()}</span>
              <p className="description">{weatherData.current.weather[0].description}</p>
            </div>
          </section>

          <section className="weather-cards">
            <div className="card"><h3>Wind</h3><p>{weatherData.current.wind.speed} {unit === 'metric' ? 'm/s' : 'mph'}</p></div>
            <div className="card"><h3>Humidity</h3><p>{weatherData.current.main.humidity}%</p></div>
            <div className="card"><h3>Sunrise</h3><p>{new Date(weatherData.current.sys.sunrise * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div>
            <div className="card"><h3>Sunset</h3><p>{new Date(weatherData.current.sys.sunset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div>
          </section>

          <section className="hourly-section">
            <h2>Hourly Forecast🌤️</h2>
            <div className="hourly-list">
              {getHourlyForecast().map((hour, index) => (
                <div key={index} className="hour-card">
                  <p>{new Date(hour.dt * 1000).toLocaleTimeString([], { hour: '2-digit' })}</p>
                  <img src={getWeatherIcon(hour.weather[0].icon)} alt="" />
                  <p>{Math.round(hour.main.temp)}{getUnitSymbol()}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="daily-section">
            <h2>6-Day Forecast🌤️</h2>
            {getDailyForecast().map((day, index) => (
              <div key={index} className="daily-card">
                <p>{index === 0 ? 'Today' : new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</p>
                <div className="daily-info">
                  <img src={getWeatherIcon(day.icon)} alt="" />
                  <p>{Math.round(day.temp_min)}{getUnitSymbol()} / {Math.round(day.temp_max)}{getUnitSymbol()}</p>
                </div>
              </div>
            ))}
          </section>
        </>
      ) : null}
    </div>
    </div>
  );
}

export default App;
