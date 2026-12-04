/* Шаг 04 · рендер дня из данных.
 * Данные: window.SCHEDULE (подключён в index.html из ../../data/schedule.js).
 * Контракт: renderDay(dayIndex) — глобальная, рисует в #app. См. README.md. */

// Одна карточка пары → строка HTML. Один шаблон на все дни.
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

  // Нет такого дня или пар нет (воскресенье) → сообщение и выход
  if (!day || !day.lessons.length) {
    var title = day ? '<h2 class="day-title">' + day.weekday + '</h2>' : '';
    app.innerHTML = title + '<p class="empty">Пар нет</p>';
    return;
  }

  // map: каждую пару превращаем в строку HTML; join(''): склеиваем строки в одну
  var cards = day.lessons.map(lessonCardHtml).join('');
  app.innerHTML = '<h2 class="day-title">' + day.weekday + '</h2>' + cards;
}

// При открытии страницы показываем понедельник
renderDay(0);
