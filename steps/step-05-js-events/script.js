/* Шаг 05 · дни, избранное, таймер. Контракт — в README.md. */

var FAV_KEY = 'kitis-de:fav';
var GROUP = 'ИСр24-1';

var currentDay = 0;   // какой день сейчас показан (индекс в SCHEDULE.days)

/* ---------- 1. Рендер дня (из шага 4) ---------- */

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

function renderDay(dayIndex) {
  var app = document.getElementById('app');
  var day = SCHEDULE.days[dayIndex];
  if (!day || !day.lessons.length) {
    var title = day ? '<h2 class="day-title">' + day.weekday + '</h2>' : '';
    app.innerHTML = title + '<p class="empty">Пар нет</p>';
    return;
  }
  app.innerHTML = '<h2 class="day-title">' + day.weekday + '</h2>' +
    day.lessons.map(lessonCardHtml).join('');
}

/* ---------- 2–3. Переключение дней ---------- */

function selectDay(i) {
  currentDay = i;
  document.querySelectorAll('.day-btn').forEach(function (btn) {
    btn.classList.toggle('active', Number(btn.dataset.day) === i);
  });
  renderDay(i);
  tick();   // сразу пересчитать подсветку и таймер для нового дня
}

document.querySelectorAll('.day-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    selectDay(Number(btn.dataset.day));   // dataset.day — строка, переводим в число
  });
});

/* ---------- 4. Избранное ---------- */

var favBtn = document.getElementById('fav-btn');

function showFav() {
  var isFav = localStorage.getItem(FAV_KEY) === GROUP;
  favBtn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
  favBtn.textContent = isFav ? '★ В избранном' : '☆ В избранное';
}

favBtn.addEventListener('click', function () {
  if (localStorage.getItem(FAV_KEY) === GROUP) {
    localStorage.removeItem(FAV_KEY);
  } else {
    localStorage.setItem(FAV_KEY, GROUP);
  }
  showFav();
});

/* ---------- 5. Время и таймер ---------- */

// Демо-время из адреса (?now=2026-11-18T10:30). Запоминаем, когда открыли страницу,
// чтобы демо-часы тоже шли вперёд, а не стояли на месте.
var demoParam = new URLSearchParams(location.search).get('now');
var demoStart = demoParam ? new Date(demoParam) : null;
var pageOpenedAt = Date.now();

function getNow() {
  if (demoStart && !isNaN(demoStart)) {
    return new Date(demoStart.getTime() + (Date.now() - pageOpenedAt));
  }
  return new Date();
}

// «ЧЧ:ММ» → минуты от начала суток
function toMinutes(hhmm) {
  var parts = hhmm.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// Дата в формате YYYY-MM-DD по МЕСТНОМУ времени (toISOString сдвинул бы в UTC)
function localDateString(d) {
  var mm = String(d.getMonth() + 1).padStart(2, '0');
  var dd = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + mm + '-' + dd;
}

// Индекс дня недели в данных, который совпадает с датой now, или -1
function findDayIndex(now) {
  var date = localDateString(now);
  for (var i = 0; i < SCHEDULE.days.length; i++) {
    if (SCHEDULE.days[i].date === date) return i;
  }
  return -1;
}

function tick() {
  var timer = document.getElementById('timer');
  var cards = document.querySelectorAll('.lesson-card');
  cards.forEach(function (card) { card.classList.remove('current'); });

  var now = getNow();
  var day = SCHEDULE.days[currentDay];
  // Подсвечивать имеет смысл только «сегодняшний» день
  if (!day || day.date !== localDateString(now) || !day.lessons.length) {
    timer.textContent = '';
    return;
  }

  var nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (var i = 0; i < day.lessons.length; i++) {
    var lesson = day.lessons[i];
    var startSec = toMinutes(lesson.start) * 60;
    var endSec = toMinutes(lesson.end) * 60;

    if (startSec <= nowSec && nowSec < endSec) {
      cards[i].classList.add('current');
      // ceil: пока осталась хоть одна секунда, показываем «1 мин», а не «0 мин»
      timer.textContent = 'До конца пары: ' + Math.ceil((endSec - nowSec) / 60) + ' мин';
      return;
    }
    if (nowSec < startSec) {
      // Перерыв или «окно» — пара ещё не началась (бонус)
      timer.textContent = 'Следующая пара ' + lesson.start;
      return;
    }
  }
  timer.textContent = 'Пары закончились';
}

/* ---------- 6. Старт ---------- */

showFav();
var startDay = demoStart ? findDayIndex(getNow()) : 0;
selectDay(startDay >= 0 ? startDay : 0);
setInterval(tick, 1000);
