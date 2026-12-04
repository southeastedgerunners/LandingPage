const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

const plusDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const nextSaturday = (from) => plusDays(from, (6 - from.getDay() + 7) % 7);
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The next time a yearly date comes round: a fixed day, or the nth Saturday of a month. */
function nextYearly(month, pick) {
  for (let year = today.getFullYear(); ; year += 1) {
    const date = pick(year, month);
    if (date >= today) return date;
  }
}
const nthSaturday = (n) => (year, month) => plusDays(nextSaturday(new Date(year, month, 1)), 7 * (n - 1));
const onDay = (day) => (year, month) => new Date(year, month, day);

// In page order: farm stand, wreath-making, solstice bonfire, seed swap. Listed soonest first.
const TOUR_RULES = [
  () => nextSaturday(today),
  () => nextYearly(11, nthSaturday(2)),
  () => nextYearly(11, onDay(21)),
  () => nextYearly(0, nthSaturday(3)),
];

function dateTheTour() {
  const list = document.querySelector(".dates");
  const rows = [...list.children].map((row, i) => ({ row, date: TOUR_RULES[i]() }));
  rows.sort((a, b) => a.date - b.date).forEach(({ row, date }) => {
    const when = row.querySelector(".date-row__when");
    when.setAttribute("datetime", isoDate(date));
    when.querySelector(".date-row__day").textContent = DAYS[date.getDay()];
    when.querySelector(".date-row__date").textContent = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
    list.append(row);
  });
}

function dateTheStartChoices(select) {
  const first = nextSaturday(today);
  select.replaceChildren(
    ...[0, 1, 2, 3].map((weeks) => {
      const date = plusDays(first, 7 * weeks);
      const label = `Saturday, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
      return new Option(label, label, weeks === 0, weeks === 0);
    }),
  );
}

const form = document.getElementById("ticket");
const recap = document.getElementById("recap");
const status = document.getElementById("ticket-status");

function firstBoxLine() {
  const start = form.elements.start.value;
  const atStand = form.elements.handoff.value === "pickup" ? " at the stand" : "";
  return `Your first box is ready ${start}${atStand}.`;
}

dateTheTour();
dateTheStartChoices(form.elements.start);
recap.textContent = firstBoxLine();

form.addEventListener("change", () => {
  recap.textContent = firstBoxLine();
  status.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = form.elements.name.value.trim().split(/\s+/)[0];
  status.textContent = `Thanks, ${name}. ${firstBoxLine()} This is a sample site, so nothing was sent.`;
});
