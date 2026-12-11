
const $ = (id) => document.getElementById(id);

let currentLocation = null;
let currentWeather = null;
let currentAirData = null;
let currentUnit = localStorage.getItem("weatherUnit") || "celsius";
let chart = null;
let searchTimer = null;

let favorites = JSON.parse(localStorage.getItem("weatherFavorites") || "[]");

// =====================================
// REALISTIC SVG WEATHER ICONS
// =====================================

function weatherSVG(type) {
    const icons = {
        sun: `
        <svg class="weather-svg sun-icon" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
                <radialGradient id="sunGrad">
                    <stop offset="0%" stop-color="#fff7ad"/>
                    <stop offset="100%" stop-color="#ffad33"/>
                </radialGradient>
            </defs>
            <g class="sun-rays" stroke="#ffd166" stroke-width="4" stroke-linecap="round">
                <path d="M50 5V16 M50 84V95 M5 50H16 M84 50H95"/>
                <path d="M18 18L26 26 M74 74L82 82 M82 18L74 26 M26 74L18 82"/>
            </g>
            <circle cx="50" cy="50" r="23" fill="url(#sunGrad)"/>
        </svg>`,

        moon: `
        <svg class="weather-svg moon-icon" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M68 12C43 16 29 42 38 64C46 84 70 91 87 78C73 100 37 99 19 75C1 50 17 17 45 9C53 7 61 8 68 12Z"
            fill="#e9efff"/>
            <circle cx="72" cy="25" r="3" fill="#fff"/>
            <circle cx="84" cy="43" r="2" fill="#fff"/>
        </svg>`,

        partly: `
        <svg class="weather-svg partly-icon" viewBox="0 0 120 100" aria-hidden="true">
            <circle cx="77" cy="34" r="20" fill="#ffbf47"/>
            <g stroke="#ffcf70" stroke-width="3" stroke-linecap="round">
                <path d="M77 5V11 M77 57V63 M48 34H54 M100 34H106 M57 14L62 19 M92 49L97 54 M97 14L92 19"/>
            </g>
            <path d="M26 75C11 75 8 54 22 48C23 29 48 24 59 40C76 34 91 46 89 61C107 62 109 84 91 87H27Z"
            fill="#e8f2ff" stroke="#c6dcf7" stroke-width="2"/>
        </svg>`,

        cloud: `
        <svg class="weather-svg cloud-icon" viewBox="0 0 120 100" aria-hidden="true">
            <path d="M27 78C9 78 7 55 23 48C24 29 49 24 61 41C79 32 99 45 95 63C112 65 109 88 91 88H28Z"
            fill="#dce9f8" stroke="#b5cce7" stroke-width="2"/>
            <path d="M31 66H78" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>
        </svg>`,

        fog: `
        <svg class="weather-svg fog-icon" viewBox="0 0 120 100" aria-hidden="true">
            <path d="M30 57C15 57 13 39 27 34C30 16 52 14 63 29C79 23 93 35 89 49H30Z"
            fill="#dce9f8" stroke="#b5cce7" stroke-width="2"/>
            <g stroke="#b8c9dd" stroke-width="4" stroke-linecap="round">
                <path d="M20 67H94 M30 79H84 M42 91H74"/>
            </g>
        </svg>`,

        drizzle: `
        <svg class="weather-svg rain-icon" viewBox="0 0 120 110" aria-hidden="true">
            <path d="M27 61C11 61 10 40 25 35C27 17 51 15 62 31C79 24 96 37 91 53C108 54 106 73 89 74H28Z"
            fill="#dce9f8" stroke="#b5cce7" stroke-width="2"/>
            <g stroke="#78c8fa" stroke-width="4" stroke-linecap="round">
                <path d="M39 83L35 91 M60 83L56 91 M81 83L77 91"/>
            </g>
        </svg>`,

        rain: `
        <svg class="weather-svg rain-icon" viewBox="0 0 120 110" aria-hidden="true">
            <path d="M27 57C11 57 10 36 25 31C27 13 51 11 62 27C79 20 96 33 91 49C108 50 106 69 89 70H28Z"
            fill="#dce9f8" stroke="#b5cce7" stroke-width="2"/>
            <g class="rain-drops" fill="#64baff">
                <path d="M34 78C29 86 29 91 34 94C39 91 39 86 34 78Z"/>
                <path d="M59 78C54 86 54 91 59 94C64 91 64 86 59 78Z"/>
                <path d="M84 78C79 86 79 91 84 94C89 91 89 86 84 78Z"/>
            </g>
        </svg>`,

        snow: `
        <svg class="weather-svg snow-icon" viewBox="0 0 120 110" aria-hidden="true">
            <path d="M27 57C11 57 10 36 25 31C27 13 51 11 62 27C79 20 96 33 91 49C108 50 106 69 89 70H28Z"
            fill="#dce9f8" stroke="#b5cce7" stroke-width="2"/>
            <g class="snowflakes" fill="#9de5ff" font-size="23" font-weight="bold">
                <text x="27" y="99">✳</text>
                <text x="52" y="99">✳</text>
                <text x="77" y="99">✳</text>
            </g>
        </svg>`,

        thunder: `
        <svg class="weather-svg thunder-icon" viewBox="0 0 120 115" aria-hidden="true">
            <path d="M27 57C11 57 10 36 25 31C27 13 51 11 62 27C79 20 96 33 91 49C108 50 106 69 89 70H28Z"
            fill="#c5d2e5" stroke="#a8bad2" stroke-width="2"/>
            <path class="lightning" d="M62 68L46 91H59L54 110L78 81H64L70 68Z"
            fill="#ffd34f" stroke="#ffbd35" stroke-width="1.5"/>
        </svg>`
    };

    return icons[type] || icons.cloud;
}

// Weather code descriptions
function getWeather(code, isDay = 1) {
    if (code === 0) {
        return [isDay ? "sun" : "moon", "Clear Sky"];
    }

    if ([1, 2].includes(code)) {
        return ["partly", "Partly Cloudy"];
    }

    if (code === 3) {
        return ["cloud", "Overcast"];
    }

    if ([45, 48].includes(code)) {
        return ["fog", "Foggy"];
    }

    if ([51, 53, 55, 56, 57].includes(code)) {
        return ["drizzle", "Drizzle"];
    }

    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return ["rain", "Rainy"];
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return ["snow", "Snowy"];
    }

    if ([95, 96, 99].includes(code)) {
        return ["thunder", "Thunderstorm"];
    }

    return ["cloud", "Unknown"];
}

// Temperature conversion
function convertTemperature(value) {
    if (currentUnit === "fahrenheit") {
        return Math.round((value * 9 / 5) + 32);
    }

    return Math.round(value);
}

function unitSymbol() {
    return currentUnit === "celsius" ? "°C" : "°F";
}

// Search for a city
async function searchCity(city) {
    $("message").textContent = "Searching for city...";

    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) throw new Error("City search failed.");

        const data = await response.json();

        if (!data.results?.length) {
            throw new Error("City not found. Try another name.");
        }

        await loadWeather(data.results[0]);

    } catch (error) {
        $("message").textContent = error.message;
    }
}

// Load weather information
async function loadWeather(location) {
    $("message").textContent = "Loading weather data...";

    try {
        const lat = location.latitude;
        const lon = location.longitude;

        const forecastURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
            `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset` +
            `&timezone=auto&forecast_days=7`;

        const airURL =
            `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
            `&current=us_aqi,pm2_5`;

        const [forecastResponse, airResponse] = await Promise.all([
            fetch(forecastURL),
            fetch(airURL)
        ]);

        if (!forecastResponse.ok) {
            throw new Error("Weather service unavailable.");
        }

        const data = await forecastResponse.json();

        let airData = null;

        if (airResponse.ok) {
            airData = await airResponse.json();
        }

        currentLocation = location;
        currentWeather = data;
        currentAirData = airData;

        displayCurrentWeather(location, data, airData);
        displayHourlyForecast(data);
        displayWeeklyForecast(data);
        renderFavorites();

        $("message").textContent = "";

    } catch (error) {
        $("message").textContent = error.message;
    }
}

// Display current weather
function displayCurrentWeather(location, data, airData) {
    const current = data.current;
    const daily = data.daily;

    const [icon, description] = getWeather(
        current.weather_code,
        current.is_day
    );

    $("cityName").textContent = location.name;
    $("countryName").textContent =
        location.country || location.admin1 || "";

    $("temperature").textContent =
        convertTemperature(current.temperature_2m) + "°";

    $("condition").textContent = description;
    $("weatherIcon").innerHTML = weatherSVG(icon);

    $("feelsLike").textContent =
        `Feels like ${convertTemperature(current.apparent_temperature)}${unitSymbol()}`;

    $("humidity").textContent =
        current.relative_humidity_2m + "%";

    $("wind").textContent =
        Math.round(current.wind_speed_10m) + " km/h";

    $("uv").textContent = daily.uv_index_max[0];

    if (airData?.current) {
        const aqi = airData.current.us_aqi;

        $("aqi").textContent = aqi ?? "--";
        $("aqiLabel").textContent = getAQILevel(aqi);
    } else {
        $("aqi").textContent = "--";
        $("aqiLabel").textContent = "Unavailable";
    }

    $("sunrise").textContent = formatTime(daily.sunrise[0]);
    $("sunset").textContent = formatTime(daily.sunset[0]);

    $("updated").textContent =
        "Local time: " + formatTime(current.time);

    updateFavoriteButton();
}

// Air quality description
function getAQILevel(aqi) {
    if (aqi == null) return "Unavailable";
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Moderate";
    if (aqi <= 150) return "Unhealthy for sensitive groups";
    if (aqi <= 200) return "Unhealthy";
    if (aqi <= 300) return "Very unhealthy";
    return "Hazardous";
}

// Format time
function formatTime(value) {
    if (!value) return "--:--";

    return new Date(value).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Hourly chart
function displayHourlyForecast(data) {
    const hourly = data.hourly;
    const now = new Date(data.current.time);

    let startIndex = hourly.time.findIndex(
        time => new Date(time) >= now
    );

    if (startIndex < 0) startIndex = 0;

    const labels = hourly.time.slice(startIndex, startIndex + 24)
        .map(time => formatTime(time));

    const values = hourly.temperature_2m
        .slice(startIndex, startIndex + 24)
        .map(value => convertTemperature(value));

    const ctx = $("temperatureChart").getContext("2d");

    if (chart) chart.destroy();

    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: `Temperature (${unitSymbol()})`,
                data: values,
                borderColor: "#8794ff",
                backgroundColor: "rgba(124,140,255,0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointBackgroundColor: "#8794ff"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--muted")
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--muted"),
                        maxTicksLimit: 8
                    },
                    grid: { display: false }
                },
                y: {
                    ticks: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--muted")
                    },
                    grid: {
                        color: "rgba(150,160,180,0.12)"
                    }
                }
            }
        }
    });
}

// Weekly forecast
function displayWeeklyForecast(data) {
    const daily = data.daily;

    $("weeklyForecast").innerHTML = daily.time.map((date, index) => {
        const [icon, description] = getWeather(
            daily.weather_code[index]
        );

        const day = new Date(date + "T12:00:00")
            .toLocaleDateString("en-US", { weekday: "short" });

        return `
            <article class="forecast-day">
                <p>${index === 0 ? "Today" : day}</p>
                <div class="day-icon">${weatherSVG(icon)}</div>
                <strong>${convertTemperature(daily.temperature_2m_max[index])}°</strong>
                <small>${convertTemperature(daily.temperature_2m_min[index])}°</small>
                <small>${description}</small>
            </article>
        `;
    }).join("");
}

// City autocomplete
$("cityInput").addEventListener("input", function() {
    clearTimeout(searchTimer);

    const query = this.value.trim();

    if (query.length < 2) {
        $("suggestions").classList.remove("show");
        return;
    }

    searchTimer = setTimeout(async () => {
        try {
            const url =
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;

            const response = await fetch(url);
            const data = await response.json();

            const results = data.results || [];

            $("suggestions").innerHTML = results.map((place, index) => `
                <button class="suggestion-item" type="button" data-index="${index}">
                    📍 ${place.name}, ${place.country || ""}
                </button>
            `).join("");

            $("suggestions").classList.toggle("show", results.length > 0);

            $("suggestions").querySelectorAll("button").forEach(button => {
                button.addEventListener("click", () => {
                    const place = results[Number(button.dataset.index)];

                    $("cityInput").value = place.name;
                    $("suggestions").classList.remove("show");

                    loadWeather(place);
                });
            });

        } catch {
            $("suggestions").classList.remove("show");
        }
    }, 350);
});

// Search form
$("searchForm").addEventListener("submit", event => {
    event.preventDefault();

    const city = $("cityInput").value.trim();

    if (!city) return;

    $("suggestions").classList.remove("show");
    searchCity(city);
});

// Favorite cities
function renderFavorites() {
    $("favorites").innerHTML = "";

    if (favorites.length === 0) {
        $("favorites").innerHTML =
            '<p style="color:var(--muted)">No favorite cities yet.</p>';
        return;
    }

    favorites.forEach((place, index) => {
        const card = document.createElement("div");
        card.className = "favorite-card";

        const openButton = document.createElement("button");
        openButton.textContent = "📍 " + place.name;
        openButton.addEventListener("click", () => loadWeather(place));

        const removeButton = document.createElement("button");
        removeButton.textContent = "✕";
        removeButton.className = "remove-favorite";
        removeButton.setAttribute("aria-label", "Remove " + place.name);

        removeButton.addEventListener("click", () => {
            favorites.splice(index, 1);
            saveFavorites();
            renderFavorites();
            updateFavoriteButton();
        });

        card.append(openButton, removeButton);
        $("favorites").appendChild(card);
    });
}

function saveFavorites() {
    localStorage.setItem(
        "weatherFavorites",
        JSON.stringify(favorites)
    );
}

$("favoriteButton").addEventListener("click", () => {
    if (!currentLocation) return;

    const exists = favorites.some(place =>
        place.latitude === currentLocation.latitude &&
        place.longitude === currentLocation.longitude
    );

    if (exists) {
        favorites = favorites.filter(place =>
            !(place.latitude === currentLocation.latitude &&
              place.longitude === currentLocation.longitude)
        );
    } else {
        favorites.push({
            name: currentLocation.name,
            country: currentLocation.country,
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude
        });
    }

    saveFavorites();
    renderFavorites();
    updateFavoriteButton();
});

function updateFavoriteButton() {
    if (!currentLocation) return;

    const exists = favorites.some(place =>
        place.latitude === currentLocation.latitude &&
        place.longitude === currentLocation.longitude
    );

    $("favoriteButton").textContent =
        exists ? "★ Remove Favorite" : "☆ Add to Favorites";
}

// Celsius / Fahrenheit
$("unitButton").addEventListener("click", () => {
    currentUnit = currentUnit === "celsius" ? "fahrenheit" : "celsius";

    localStorage.setItem("weatherUnit", currentUnit);

    $("unitButton").querySelector("span").textContent =
        currentUnit === "celsius" ? "Switch to °F" : "Switch to °C";

    if (currentLocation && currentWeather) {
        displayCurrentWeather(
            currentLocation,
            currentWeather,
            currentAirData
        );

        displayHourlyForecast(currentWeather);
        displayWeeklyForecast(currentWeather);
    }
});

// Dark / Light theme
function applyTheme() {
    const light = localStorage.getItem("weatherTheme") === "light";

    document.body.classList.toggle("light", light);

    $("themeButton").querySelector("span").textContent =
        light ? "Dark Mode" : "Light Mode";
}

$("themeButton").addEventListener("click", () => {
    const isLight = document.body.classList.contains("light");

    localStorage.setItem(
        "weatherTheme",
        isLight ? "dark" : "light"
    );

    applyTheme();

    if (currentWeather) displayHourlyForecast(currentWeather);
});

// Current location
$("locationButton").addEventListener("click", () => {
    if (!navigator.geolocation) {
        $("message").textContent = "Location is not supported by your browser.";
        return;
    }

    $("message").textContent = "Finding your location...";

    navigator.geolocation.getCurrentPosition(
        async position => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const url =
                    `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=en&format=json`;

                const response = await fetch(url);
                const data = await response.json();

                const place = data.results?.[0] || {
                    name: "My Location",
                    latitude: lat,
                    longitude: lon
                };

                place.latitude = lat;
                place.longitude = lon;

                await loadWeather(place);

            } catch {
                await loadWeather({
                    name: "My Location",
                    latitude: lat,
                    longitude: lon
                });
            }
        },
        () => {
            $("message").textContent =
                "Location permission denied or unavailable.";
        },
        { enableHighAccuracy: false, timeout: 10000 }
    );
});

// Initial setup
applyTheme();

$("unitButton").querySelector("span").textContent =
    currentUnit === "celsius" ? "Switch to °F" : "Switch to °C";

renderFavorites();
searchCity("Dhaka");
