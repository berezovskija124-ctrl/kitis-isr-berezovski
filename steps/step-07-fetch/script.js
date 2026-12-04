/* Шаг 07 · fetch + состояния. Контракт — в README.md (там же каркас loadSchedule).
 * Рендер карточек перенеси из шага 4/5. */

var DATA_URL = '../../data/schedule.json';
var lastUrl = DATA_URL;
var statusEl = document.getElementById('status');
var retryEl = document.getElementById('retry');
var appEl = document.getElementById('app');

/* Рендер (из шагов 4–5): одна карточка → строка HTML */
function lessonCardHtml(lesson) {
  var room = lesson.room === null ? 'Дистант' : 'ауд. ' + lesson.room;
  return '<div class="lesson-card" style="--subject-color:' + lesson.color + '">' +
    '<span class="lesson-num">' + lesson.badge + '</span>' +
    '<div>' +
      '<div class="lesson-subject">' + lesson.subject + '</div>' +
      '<div class="lesson-meta">' + lesson.start + '–' + lesson.end + ' · ' +
        lesson.teacher + ' · ' + room + '</div>' +
    '</div>' +
  '</div>';
}

function renderDay(day) {
  appEl.innerHTML = '<h2 class="day-title">' + day.weekday + '</h2>' +
    day.lessons.map(lessonCardHtml).join('');
}

/* Неделя пустая, если дней нет или ни в одном дне нет пар */
function isEmptyWeek(data) {
  if (!data || !Array.isArray(data.days) || data.days.length === 0) return true;
  return data.days.every(function (day) { return day.lessons.length === 0; });
}

async function loadSchedule(url) {
  lastUrl = url;
  statusEl.hidden = false;
  statusEl.textContent = 'Загрузка…';
  retryEl.hidden = true;
  appEl.innerHTML = '';

  try {
    var response = await fetch(url);
    // fetch НЕ бросает ошибку на 404/500 — сервер ведь ответил. Проверяем сами.
    if (!response.ok) throw new Error('HTTP ' + response.status);
    var data = await response.json();   // битый JSON тоже бросит ошибку → в catch

    if (isEmptyWeek(data)) {
      statusEl.textContent = 'Пар нет';
      return;
    }

    renderDay(data.days[0]);            // понедельник
    statusEl.textContent = 'Готово';
    statusEl.hidden = true;
  } catch (e) {
    statusEl.textContent = 'Не удалось загрузить расписание';
    retryEl.hidden = false;
  }
}

/* Повтор — последний адрес (готово) */
retryEl.addEventListener('click', function () { loadSchedule(lastUrl); });

/* Автозагрузка при открытии (готово) */
loadSchedule(DATA_URL);
