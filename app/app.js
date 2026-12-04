/* Шаг 08 · Бронирование аудиторий.
 *
 * Модель данных (всё в localStorage):
 *   kitis-de:users    — [{ fio, phone, email, password, role }]  role: 'student' | 'admin'
 *   kitis-de:session  — { email }  (кто вошёл)
 *   kitis-de:bookings — [{ id, email, room, date, pair, purpose, status, reason }]
 *                       status: 'новая' | 'подтверждена' | 'отклонена'
 *
 * Заявка хранит только email автора — ФИО берётся из users по email,
 * чтобы одни и те же данные не лежали в двух местах.
 *
 * Админа назначаем вручную через консоль браузера (для прототипа):
 *   var u = JSON.parse(localStorage['kitis-de:users']);
 *   u[0].role = 'admin';
 *   localStorage['kitis-de:users'] = JSON.stringify(u);
 */

var USERS_KEY = 'kitis-de:users';
var SESSION_KEY = 'kitis-de:session';
var BOOKINGS_KEY = 'kitis-de:bookings';

/* ---------- Хранилище ---------- */

function load(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;   // данные испорчены вручную — работаем с пустыми
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers() { return load(USERS_KEY, []); }
function getBookings() { return load(BOOKINGS_KEY, []); }

function currentUser() {
  var session = load(SESSION_KEY, null);
  if (!session) return null;
  return getUsers().find(function (u) { return u.email === session.email; }) || null;
}

function userByEmail(email) {
  return getUsers().find(function (u) { return u.email === email; }) || null;
}

/* ---------- Мелкие помощники ---------- */

function $(id) { return document.getElementById(id); }

function show(el, text) {
  el.textContent = text;
  el.hidden = false;
}

function hide(el) { el.hidden = true; }

// Экранирование: текст пользователя попадает в innerHTML, поэтому теги в нём обезвреживаем
function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
  });
}

// Сегодняшняя дата как YYYY-MM-DD по местному времени (toISOString сдвинул бы в UTC)
function todayString() {
  var d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

// 2026-11-18 → 18.11.2026
function formatDate(iso) {
  var parts = iso.split('-');
  return parts[2] + '.' + parts[1] + '.' + parts[0];
}

/* ---------- Регистрация и вход ---------- */

$('reg-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var errorEl = $('reg-error');
  var successEl = $('reg-success');
  hide(errorEl);
  hide(successEl);

  var fio = $('reg-fio').value.trim();
  var phone = $('reg-phone').value.trim();
  var email = $('reg-email').value.trim().toLowerCase();
  var password = $('reg-password').value;

  if (!fio || !phone || !email || !password) return show(errorEl, 'Заполните все поля.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return show(errorEl, 'E-mail введён неверно.');
  if (password.length < 6) return show(errorEl, 'Пароль не короче 6 символов.');
  if (userByEmail(email)) return show(errorEl, 'Такой e-mail уже зарегистрирован.');

  var users = getUsers();
  // Пароль в открытом виде — так нельзя на сервере; на шаге 9 будет password_hash
  users.push({ fio: fio, phone: phone, email: email, password: password, role: 'student' });
  save(USERS_KEY, users);

  $('reg-form').reset();
  show(successEl, 'Аккаунт создан, можно войти.');
});

$('login-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var errorEl = $('login-error');
  hide(errorEl);

  var email = $('login-email').value.trim().toLowerCase();
  var password = $('login-password').value;
  var user = userByEmail(email);

  // Ошибка одна и та же: по ней нельзя узнать, есть ли такой e-mail
  if (!user || user.password !== password) {
    return show(errorEl, 'Неверный e-mail или пароль.');
  }

  save(SESSION_KEY, { email: user.email });
  $('login-form').reset();
  render();
});

$('logout-btn').addEventListener('click', function () {
  localStorage.removeItem(SESSION_KEY);
  render();
});

/* ---------- Заявка студента ---------- */

$('booking-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var errorEl = $('booking-error');
  var successEl = $('booking-success');
  hide(errorEl);
  hide(successEl);

  var user = currentUser();
  if (!user) return render();

  var room = $('b-room').value;
  var date = $('b-date').value;
  var pair = $('b-pair').value;
  var purpose = $('b-purpose').value.trim();

  if (!room || !date || !pair || !purpose) return show(errorEl, 'Заполните все поля.');
  if (date < todayString()) return show(errorEl, 'Дата не может быть в прошлом.');

  var bookings = getBookings();
  bookings.push({
    id: Date.now(),          // для прототипа хватает метки времени
    email: user.email,
    room: room,
    date: date,
    pair: Number(pair),
    purpose: purpose,
    status: 'новая',
    reason: ''
  });
  save(BOOKINGS_KEY, bookings);

  $('booking-form').reset();
  show(successEl, 'Заявка отправлена.');
  render();
});

/* ---------- Решение админа ---------- */

// Подтверждена ли уже другая заявка на ту же аудиторию, дату и пару.
// Новые и отклонённые заявки не мешают: занимает аудиторию только подтверждённая.
function findConflict(booking) {
  return getBookings().find(function (other) {
    return other.id !== booking.id &&
      other.status === 'подтверждена' &&
      other.room === booking.room &&
      other.date === booking.date &&
      other.pair === booking.pair;
  }) || null;
}

function approve(id) {
  var messageEl = $('admin-message');
  hide(messageEl);

  var bookings = getBookings();
  var booking = bookings.find(function (b) { return b.id === id; });
  if (!booking || booking.status !== 'новая') return;   // из конечного статуса назад нельзя

  var conflict = findConflict(booking);
  if (conflict) {
    show(messageEl, booking.room + ' уже занята на ' + formatDate(booking.date) +
      ', ' + booking.pair + ' пара');
    return;   // статус не меняем
  }

  booking.status = 'подтверждена';
  save(BOOKINGS_KEY, bookings);
  render();
}

function reject(id, reason) {
  var messageEl = $('admin-message');
  hide(messageEl);

  if (!reason.trim()) {
    show(messageEl, 'Отклонение только с причиной.');
    return;
  }

  var bookings = getBookings();
  var booking = bookings.find(function (b) { return b.id === id; });
  if (!booking || booking.status !== 'новая') return;

  booking.status = 'отклонена';
  booking.reason = reason.trim();
  save(BOOKINGS_KEY, bookings);
  render();
}

/* ---------- Отрисовка ---------- */

var STATUS_CLASS = {
  'новая': 'status-new',
  'подтверждена': 'status-approved',
  'отклонена': 'status-rejected'
};

function bookingHtml(booking, forAdmin) {
  var author = userByEmail(booking.email);
  var authorLine = forAdmin && author
    ? '<p class="muted">' + escapeHtml(author.fio) + ' · ' + escapeHtml(author.email) + '</p>'
    : '';
  var reasonLine = booking.reason
    ? '<p class="muted">Причина отказа: ' + escapeHtml(booking.reason) + '</p>'
    : '';
  // Кнопки — только у админа и только пока заявка новая
  var actions = forAdmin && booking.status === 'новая'
    ? '<div class="actions">' +
        '<button class="btn btn-ok" type="button" data-approve="' + booking.id + '">Подтвердить</button>' +
        '<input type="text" placeholder="Причина отказа" data-reason="' + booking.id + '">' +
        '<button class="btn btn-no" type="button" data-reject="' + booking.id + '">Отклонить</button>' +
      '</div>'
    : '';

  return '<article class="booking ' + STATUS_CLASS[booking.status] + '">' +
    '<div class="booking-head">' +
      '<span>Ауд. ' + escapeHtml(booking.room) + '</span>' +
      '<span class="badge">' + booking.status + '</span>' +
    '</div>' +
    '<p>' + formatDate(booking.date) + ' · ' + booking.pair + ' пара</p>' +
    '<p>' + escapeHtml(booking.purpose) + '</p>' +
    authorLine + reasonLine + actions +
  '</article>';
}

function renderList(container, bookings, forAdmin, emptyText) {
  if (!bookings.length) {
    container.innerHTML = '<p class="empty">' + emptyText + '</p>';
    return;
  }
  // Свежие заявки сверху
  var sorted = bookings.slice().sort(function (a, b) { return b.id - a.id; });
  container.innerHTML = sorted.map(function (b) { return bookingHtml(b, forAdmin); }).join('');
}

function render() {
  var user = currentUser();
  var guestView = $('guest-view');
  var studentView = $('student-view');
  var adminView = $('admin-view');

  // Не вошёл → доступны только формы входа и регистрации
  if (!user) {
    guestView.hidden = false;
    studentView.hidden = true;
    adminView.hidden = true;
    $('user-box').hidden = true;
    return;
  }

  guestView.hidden = true;
  $('user-box').hidden = false;
  $('user-name').textContent = user.fio;
  $('user-role').textContent = user.role === 'admin' ? 'админ' : 'студент';

  if (user.role === 'admin') {
    studentView.hidden = true;
    adminView.hidden = false;
    renderList($('all-bookings'), getBookings(), true, 'Заявок пока нет.');
  } else {
    adminView.hidden = true;
    studentView.hidden = false;
    $('b-date').min = todayString();   // прошлое не выбрать и в календаре
    var mine = getBookings().filter(function (b) { return b.email === user.email; });
    renderList($('my-bookings'), mine, false, 'Вы ещё не отправляли заявок.');
  }
}

// Один обработчик на весь список: кнопки создаются заново при каждой отрисовке
document.addEventListener('click', function (event) {
  var approveId = event.target.dataset.approve;
  var rejectId = event.target.dataset.reject;

  if (approveId) approve(Number(approveId));
  if (rejectId) {
    var input = document.querySelector('[data-reason="' + rejectId + '"]');
    reject(Number(rejectId), input ? input.value : '');
  }
});

render();
