const API_KEY = "e410f38079af4cf79aa416c64f580189";
const BASE_URL = "https://api.openweathermap.org/data/2.5";
const DEFAULT_CITY = "Makhachkala,RU";
const ICON_PATH = "assets/img/ics/";
const DEFAULT_ICON = `${ICON_PATH}default.svg`;

const searchInput = document.querySelector(".weather-panel__search-input");
const currentIcon = document.querySelector(".weather-panel__current-icon");
const temperature = document.querySelector(".weather-panel__temperature");
const dateElement = document.querySelector(".weather-panel__date");
const conditionCloudy = document.querySelector(
  ".weather-panel__condition--cloudy p"
);
const conditionPrecipitation = document.querySelector(
  ".weather-panel__condition--precipitation p"
);
const cityElement = document.querySelector(".weather-panel__city");
const windElement = document.querySelector(
  ".weather-panel__details-items .weather-panel__detail:nth-child(1) .weather-panel__detail-value"
);
const precipitationElement = document.querySelector(
  ".weather-panel__details-items .weather-panel__detail:nth-child(2) .weather-panel__detail-value"
);
const weeklyForecast = document.querySelectorAll(".weather-panel__day");

async function fetchWeather(city) {
  try {
    console.log(`[INFO] Запрос текущей погоды для: ${city}`);
    const currentResponse = await fetch(
      `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric&lang=ru`
    );
    if (!currentResponse.ok) {
      const errorText = await currentResponse.text();
      console.error(
        `[ERROR] Статус ответа: ${currentResponse.status}, Текст: ${errorText}`
      );
      if (currentResponse.status === 404)
        throw new Error(
          'Город не найден. Попробуйте написать название на английском, например, "Makhachkala,RU".'
        );
      if (currentResponse.status === 401)
        throw new Error(
          "Недействительный API-ключ. Создайте новый на https://home.openweathermap.org/api_keys и замените в script.js."
        );
      if (currentResponse.status === 429)
        throw new Error(
          "Превышен лимит запросов. Подождите 10–15 минут или используйте новый ключ."
        );
      throw new Error(`Ошибка при получении текущей погоды: ${errorText}`);
    }
    const currentData = await currentResponse.json();
    console.log("[INFO] Текущая погода получена:", currentData);

    console.log(`[INFO] Запрос прогноза для: ${city}`);
    const forecastResponse = await fetch(
      `${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=metric&lang=ru`
    );
    if (!forecastResponse.ok) {
      const errorText = await forecastResponse.text();
      console.error(
        `[ERROR] Статус ответа: ${forecastResponse.status}, Текст: ${errorText}`
      );
      throw new Error(`Ошибка при получении прогноза: ${errorText}`);
    }
    const forecastData = await forecastResponse.json();
    console.log("[INFO] Прогноз получен:", forecastData);

    updateCurrentWeather(currentData);
    updateWeeklyForecast(forecastData);
  } catch (error) {
    alert(error.message);
    console.error("[ERROR] Подробности ошибки:", error.message, error.stack);
  }
}

function updateCurrentWeather(data) {
  console.log("[INFO] Обновление текущей погоды");
  temperature.innerHTML = `${Math.round(data.main.temp)} <sup>°C</sup>`;
  const iconCode = data.weather[0].icon;
  const iconPath = `${ICON_PATH}weather-${iconCode}.svg`;
  console.log(`[INFO] Установка иконки текущей погоды: ${iconPath}`);
  console.log(`[INFO] Описание погоды: ${data.weather[0].description}`);
  console.log(
    `[INFO] Осадки: ${data.rain ? JSON.stringify(data.rain) : "Нет осадков"}`
  );
  if (iconCode === "09d" || iconCode === "09n") {
    console.log(
      "[INFO] Обнаружен сильный дождь (ливень), код иконки:",
      iconCode
    );
  }
  currentIcon.src = iconPath;
  currentIcon.alt = data.weather[0].description;
  currentIcon.onerror = () => {
    console.warn(`[WARN] Иконка не найдена: ${iconPath}, использую заглушку`);
    currentIcon.src = DEFAULT_ICON;
  };

  const date = new Date();
  const days = [
    "Воскресенье",
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
  ];
  dateElement.innerHTML = `${
    days[date.getDay()]
  }, <span>${date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  })}</span>`;

  conditionCloudy.textContent = data.weather[0].description;
  const precipitation = data.rain
    ? `${Math.round(data.rain["1h"] || 0)} мм`
    : "0%";
  conditionPrecipitation.textContent = `Осадки - ${precipitation}`;
  cityElement.textContent = data.name;
  windElement.textContent = `${Math.round(data.wind.speed)}`;
  precipitationElement.textContent = precipitation.includes("мм")
    ? Math.round(data.rain?.["1h"] || 0)
    : 0;
}

function updateWeeklyForecast(data) {
  console.log("[INFO] Обновление прогноза на 6 дней");
  console.log(
    "[INFO] Количество элементов .weather-panel__day:",
    weeklyForecast.length
  );

  // Фильтрация данных для 6 дней
  const dailyData = [];
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0); // Начало текущего дня
  for (let i = 1; dailyData.length < 6 && i < data.list.length; i++) {
    const forecastDate = new Date(data.list[i].dt * 1000);
    if (
      forecastDate.getHours() === 12 &&
      forecastDate.getDate() !== currentDate.getDate()
    ) {
      dailyData.push(data.list[i]);
      currentDate = forecastDate;
    }
  }
  console.log(
    "[INFO] Данные прогноза для 6 дней:",
    dailyData.length,
    "элементов",
    dailyData
  );

  if (weeklyForecast.length < 6) {
    console.warn(
      "[WARN] Недостаточно элементов .weather-panel__day в HTML. Требуется 6, найдено:",
      weeklyForecast.length
    );
  }
  if (dailyData.length < 6) {
    console.warn(
      "[WARN] API вернул недостаточно данных для 6 дней:",
      dailyData.length
    );
  }

  const days = [
    "Воскресенье",
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница",
    "Суббота",
  ];
  weeklyForecast.forEach((dayElement, index) => {
    if (dailyData[index]) {
      const date = new Date(dailyData[index].dt * 1000);
      const dayName = days[date.getDay()];
      const dayDate = date.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
      });

      console.log(`[INFO] Обновление дня ${index + 1}: ${dayName}, ${dayDate}`);
      dayElement.querySelector(".weather-panel__day-name").textContent =
        dayName;
      dayElement.querySelector(".weather-panel__day-date").textContent =
        dayDate;
      const iconPath = `${ICON_PATH}weather-${dailyData[index].weather[0].icon}.svg`;
      console.log(`[INFO] Установка иконки для дня ${index + 1}: ${iconPath}`);
      console.log(
        `[INFO] Описание погоды для дня ${index + 1}: ${
          dailyData[index].weather[0].description
        }`
      );
      console.log(
        `[INFO] Осадки для дня ${index + 1}: ${
          dailyData[index].rain
            ? JSON.stringify(dailyData[index].rain)
            : "Нет осадков"
        }`
      );
      if (
        dailyData[index].weather[0].icon === "09d" ||
        dailyData[index].weather[0].icon === "09n"
      ) {
        console.log(
          `[INFO] Обнаружен сильный дождь для дня ${index + 1}, код иконки:`,
          dailyData[index].weather[0].icon
        );
      }
      const dayIcon = dayElement.querySelector("img");
      dayIcon.src = iconPath;
      dayIcon.alt = dailyData[index].weather[0].description;
      dayIcon.onerror = () => {
        console.warn(
          `[WARN] Иконка не найдена: ${iconPath}, использую заглушку`
        );
        dayIcon.src = DEFAULT_ICON;
      };
      dayElement.querySelector(
        ".weather-panel__day-temp"
      ).innerHTML = `${Math.round(
        dailyData[index].main.temp
      )}° <span class="weather-panel__day-temp--night">${Math.round(
        dailyData[index].main.temp_min
      )}°</span>`;
    } else {
      console.warn(`[WARN] Данные для дня ${index + 1} отсутствуют`);
      dayElement.querySelector(".weather-panel__day-name").textContent =
        "Нет данных";
      dayElement.querySelector(".weather-panel__day-date").textContent = "";
      dayElement.querySelector("img").src = DEFAULT_ICON;
      dayElement.querySelector(".weather-panel__day-temp").innerHTML = "-";
    }
  });
}

searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && searchInput.value.trim()) {
    console.log(`[INFO] Пользователь ввёл город: ${searchInput.value.trim()}`);
    fetchWeather(searchInput.value.trim());
    searchInput.value = "";
  }
});

console.log("[INFO] Загрузка страницы, начальный запрос для:", DEFAULT_CITY);
fetchWeather(DEFAULT_CITY);
