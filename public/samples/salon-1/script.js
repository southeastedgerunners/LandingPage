const DAYS = {
  fri: { name: 'Friday', times: ['2:30', '3:15', '5:00'] },
  sat: { name: 'Saturday', times: ['10:30', '1:00', '4:45'] },
  tue: { name: 'Tuesday', times: ['11:00', '2:30', '5:30'] },
  wed: { name: 'Wednesday', times: ['10:00', '12:15', '3:45'] },
  thu: { name: 'Thursday', times: ['1:30', '3:00', '6:00'] },
};

const form = document.getElementById('book-form');
const service = document.getElementById('service');
const nameInput = document.getElementById('name');
const phoneInput = document.getElementById('phone');
const confirmLine = form.querySelector('.confirm');
const timeRadios = [...form.querySelectorAll('input[name="time"]')];

const checked = (scope, name) => scope.querySelector(`input[name="${name}"]:checked`);
const setText = (selector, text) => {
  document.querySelectorAll(selector).forEach((el) => { el.textContent = text; });
};

function renderRecap() {
  const day = DAYS[checked(form, 'day').value];
  const firstName = nameInput.value.trim().split(/\s+/)[0];
  const phone = phoneInput.value.trim();
  setText('[data-day]', day.name);
  setText('[data-day-upper]', day.name.toUpperCase());
  setText('[data-time]', checked(form, 'time').value);
  setText('[data-name]', firstName || 'you');
  setText('[data-phone]', phone || 'you');
  confirmLine.hidden = true;
}

// A time already gone today is hidden; if it was the chosen one, the first time still shown is chosen.
function hidePast(radios, dayKey) {
  radios.forEach((radio) => { radio.closest('label').hidden = dayKey === todayKey && !ahead(radio.value); });
  if (radios.find((radio) => radio.checked)?.closest('label').hidden !== false) {
    radios.find((radio) => !radio.closest('label').hidden).checked = true;
  }
}

function showDay(dayKey) {
  DAYS[dayKey].times.forEach((time, i) => {
    timeRadios[i].value = time;
    timeRadios[i].nextElementSibling.querySelector('.chip-text').textContent = time;
  });
  hidePast(timeRadios, dayKey);
  renderRecap();
}

form.addEventListener('change', (event) => {
  const { name, value } = event.target;
  if (name === 'day') showDay(value);
  else if (name === 'service') {
    service.nextElementSibling.textContent = service.selectedOptions[0].dataset.price;
    const set = document.querySelector(`input[name="set"][value="${value}"]`);
    if (set) set.checked = true;
    confirmLine.hidden = true;
  } else renderRecap();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const day = DAYS[checked(form, 'day').value].name;
  const time = checked(form, 'time').value;
  const firstName = nameInput.value.trim().split(/\s+/)[0];
  confirmLine.textContent = `You're on the card for ${day} at ${time}, ${firstName}. This is a sample site, so nothing was sent and no time is held.`;
  confirmLine.hidden = false;
});

document.querySelector('.set-list').addEventListener('change', (event) => {
  service.value = event.target.value;
  service.dispatchEvent(new Event('change', { bubbles: true }));
});

const today = document.querySelector('.today');
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const now = new Date();
// The card writes times without am or pm. The studio opens at 10, so 1:30 is in the afternoon.
const ahead = (time) => {
  const [hour, minute] = time.split(':').map(Number);
  return (hour < 10 ? hour + 12 : hour) * 60 + minute > now.getHours() * 60 + now.getMinutes();
};

// The next five days the studio is open, counted from today while today still has a time ahead.
function openDays() {
  const days = [];
  for (const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()); days.length < 5; day.setDate(day.getDate() + 1)) {
    const open = DAYS[WEEKDAYS[day.getDay()]];
    if (open && (day.toDateString() !== now.toDateString() || open.times.some(ahead))) days.push(new Date(day));
  }
  return days;
}

const days = openDays();
const firstKey = WEEKDAYS[days[0].getDay()];
const isToday = days[0].toDateString() === now.toDateString();
const todayKey = isToday ? firstKey : null;

form.querySelectorAll('input[name="day"]').forEach((input, i) => {
  input.value = WEEKDAYS[days[i].getDay()];
  input.checked = i === 0;
  input.nextElementSibling.querySelector('.dow').textContent = input.value.toUpperCase();
  input.nextElementSibling.querySelector('.dom').textContent = String(days[i].getDate());
});
showDay(firstKey);

document.getElementById('today-label').textContent = isToday ? 'OPEN TODAY' : 'NEXT OPEN';
today.querySelector('.today-date').textContent = longDate.format(days[0]);
setText('[data-today-when]', isToday ? 'today' : DAYS[firstKey].name);
const todayRadios = [...today.querySelectorAll('input[name="today-time"]')];
todayRadios.forEach((input, i) => {
  input.value = DAYS[firstKey].times[i];
  input.nextElementSibling.lastChild.textContent = input.value;
});
hidePast(todayRadios, firstKey);
setText('[data-today-time]', checked(today, 'today-time').value);


today.addEventListener('change', (event) => {
  setText('[data-today-time]', event.target.value);
});

today.addEventListener('submit', (event) => {
  event.preventDefault();
  const time = checked(today, 'today-time').value;
  form.querySelector(`input[name="day"][value="${firstKey}"]`).checked = true;
  showDay(firstKey);
  timeRadios.find((radio) => radio.value === time).checked = true;
  renderRecap();
  document.getElementById('book').scrollIntoView({ block: 'start' });
  document.getElementById('book-title').focus({ preventScroll: true });
});
