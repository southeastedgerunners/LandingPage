const form = document.getElementById('signup');
const recap = document.getElementById('recap');
const confirmation = document.getElementById('confirm');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const PHASES = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];

// Mean lunar cycle from a known new moon: right to within a day or so, which is all an almanac line needs.
function moonPhase(date) {
  const age = ((((date - KNOWN_NEW_MOON) / 86400000) % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
  return PHASES[Math.round((age / SYNODIC_DAYS) * 8) % 8];
}

const shortDate = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// This week's almanac line, and the next four weeks (from Monday) a box can start.
function dateThePage(now) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  document.querySelector('.entry-head').textContent = `Week of ${shortDate(monday)} · ${moonPhase(now)}`;
  form.elements.start.replaceChildren(
    ...[1, 2, 3, 4].map((weeks) => {
      const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7 * weeks);
      return new Option(`Week of ${shortDate(start)}`, isoDate(start), weeks === 1, weeks === 1);
    }),
  );
}

function firstPickup(weekStart) {
  const [y, m, d] = weekStart.split('-').map(Number);
  const thursday = new Date(Date.UTC(y, m - 1, d + 3));
  return `Thursday, ${MONTHS[thursday.getUTCMonth()]} ${thursday.getUTCDate()}`;
}

function choices() {
  const size = form.querySelector('input[name="size"]:checked');
  return {
    sizeName: size.dataset.name,
    price: size.dataset.price,
    pickup: firstPickup(form.elements.start.value),
  };
}

function updateRecap() {
  const { sizeName, price, pickup } = choices();
  recap.textContent = `${sizeName} at $${price} a week. Your first pickup is ${pickup}.`;
  confirmation.hidden = true;
}

form.addEventListener('change', updateRecap);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { sizeName, pickup } = choices();
  const firstName = form.elements.name.value.trim().split(/\s+/)[0];
  const message = `Thank you, ${firstName}. Your ${sizeName.toLowerCase()} starts ${pickup}. This is a sample site, so nothing was sent.`;
  confirmation.hidden = false;
  confirmation.textContent = '';
  requestAnimationFrame(() => { confirmation.textContent = message; });
});

dateThePage(new Date());
updateRecap();
