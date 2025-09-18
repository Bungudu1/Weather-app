// ---------- CONFIG ----------
const apiKey = "5cf540a5328f7416cbb56d51c74c2c96"; // 
const defaultCity = "Lagos";   // shown on first load

// ---------- DOM ----------
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const quickCities = document.getElementById('quickCities');
const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');
const geoBtn = document.getElementById('geoBtn');
const clearBtn = document.getElementById('clearBtn');
const unitC = document.getElementById('unitC');
const unitF = document.getElementById('unitF');

// ---------- Events ----------
searchForm.addEventListener('submit', e => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (q) fetchWeatherByCity(q);
});

quickCities.addEventListener('change', () => {
  const city = quickCities.value;
  if (city) {
    searchInput.value = city;
    fetchWeatherByCity(city);
  }
});

geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return showError("Geolocation not supported by your browser.");
  navigator.geolocation.getCurrentPosition(pos => {
    fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
  }, err => {
    showError("Unable to get location: " + err.message);
  });
});

clearBtn.addEventListener('click', () => {
  resultDiv.innerHTML = "";
  searchInput.value = "";
  document.body.className = "bg-transition";
  localStorage.removeItem('lastCity');
});

unitC.addEventListener('change', () => {
  const last = localStorage.getItem('lastCity');
  if (last) fetchWeatherByCity(last);
});
unitF.addEventListener('change', () => {
  const last = localStorage.getItem('lastCity');
  if (last) fetchWeatherByCity(last);
});

// ---------- Helpers ----------
function units() {
  return unitF.checked ? "imperial" : "metric";
}

function showLoading() {
  resultDiv.innerHTML = `
    <div class="d-flex justify-content-center my-4">
      <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>
    </div>`;
}

function showError(msg) {
  resultDiv.innerHTML = `
    <div class="alert alert-danger" role="alert">${msg}</div>
  `;
}

function applyBackground(weatherId, main) {
  // map OpenWeather weather id ranges to classes
  let cls = "bg-transition";
  if (weatherId >= 200 && weatherId < 300) cls = "bg-thunder";
  else if (weatherId >= 300 && weatherId < 600) cls = "bg-rain";
  else if (weatherId >= 600 && weatherId < 700) cls = "bg-snow";
  else if (weatherId >= 700 && weatherId < 800) cls = "bg-mist";
  else if (weatherId === 800) cls = "bg-clear";
  else if (weatherId > 800) cls = "bg-clouds";
  // small override by main
  if (main && main.toLowerCase().includes("clear")) cls = "bg-clear";
  document.body.className = cls;
}

function weatherHtml(data) {
  const icon = data.weather[0].icon;
  const description = capitalize(data.weather[0].description);
  const temp = Math.round(data.main.temp);
  const feels = Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const wind = data.wind.speed;
  const city = `${data.name}${data.sys && data.sys.country ? ", " + data.sys.country : ""}`;
  const unitSymbol = units() === "metric" ? "°C" : "°F";
  const windUnit = units() === "metric" ? "m/s" : "mph";

  return `
    <div class="weather-card card p-3 shadow-sm">
      <div class="weather-main">
        <h2 class="mb-1">${city}</h2>
        <p class="mb-1 lead">${temp}${unitSymbol} — ${description}</p>
        <p class="mb-0 small">Feels like: ${feels}${unitSymbol} • Humidity: ${humidity}% • Wind: ${wind} ${windUnit}</p>
      </div>
      <div class="weather-icon text-end">
        <img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="${description}" />
      </div>
    </div>
  `;
}

function capitalize(s){
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------- Fetching ----------
async function fetchWeatherByCity(city) {
  showLoading();
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=${units()}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok || data.cod == "404") {
      showError(data.message || "City not found");
      return;
    }
    resultDiv.innerHTML = weatherHtml(data);
    applyBackground(data.weather[0].id, data.weather[0].main);
    localStorage.setItem('lastCity', city);
  } catch (err) {
    showError("Network error. Try again.");
    console.error(err);
  }
}

async function fetchWeatherByCoords(lat, lon) {
  showLoading();
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=${units()}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) {
      showError(data.message || "Unable to fetch weather for your location.");
      return;
    }
    resultDiv.innerHTML = weatherHtml(data);
    applyBackground(data.weather[0].id, data.weather[0].main);
    localStorage.setItem('lastCity', `${data.name}`);
  } catch (err) {
    showError("Network error. Try again.");
    console.error(err);
  }
}

// ---------- On load: show saved or default ----------
document.addEventListener('DOMContentLoaded', () => {
  const last = localStorage.getItem('lastCity') || defaultCity;
  searchInput.value = last;
  // small delay to show spinner UX
  setTimeout(() => fetchWeatherByCity(last), 300);
});