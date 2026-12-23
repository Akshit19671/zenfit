// BMI Calculator
const bmiForm = document.getElementById('bmi-form');
const bmiResult = document.getElementById('bmi-result');

function calculateBMI(e) {
  if (e) e.preventDefault();
  const weight = parseFloat(document.getElementById('bmi-weight').value);
  const heightCm = parseFloat(document.getElementById('bmi-height').value);
  const heightM = heightCm / 100;
  const bmi = weight / (heightM * heightM);

  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi >= 25 && bmi < 30) category = 'Overweight';
  else if (bmi >= 30) category = 'Obese';

  bmiResult.innerHTML = `<strong>BMI: ${bmi.toFixed(1)}</strong> &mdash; ${category}`;
  bmiResult.classList.add('visible');
}

bmiForm.addEventListener('submit', calculateBMI);
calculateBMI();

// Calorie Estimator (Mifflin-St Jeor)
const calForm = document.getElementById('cal-form');
const calResult = document.getElementById('cal-result');

function estimateCalories(e) {
  if (e) e.preventDefault();
  const age = parseFloat(document.getElementById('cal-age').value);
  const sex = document.getElementById('cal-sex').value;
  const weight = parseFloat(document.getElementById('cal-weight').value);
  const height = parseFloat(document.getElementById('cal-height').value);
  const activity = parseFloat(document.getElementById('cal-activity').value);

  const bmr =
    sex === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;

  const tdee = Math.round(bmr * activity);
  calResult.innerHTML = `
    <div><strong>Maintenance:</strong> ${tdee} kcal/day</div>
    <div><strong>Mild Fat Loss:</strong> ${tdee - 350} kcal/day</div>
    <div><strong>Lean Surplus:</strong> ${tdee + 300} kcal/day</div>
  `;
  calResult.classList.add('visible');
}

calForm.addEventListener('submit', estimateCalories);
estimateCalories();

// Water Intake Tracker
const WATER_GOAL = 2500;
const STORAGE_KEY = 'zenfit_water_ml';
let waterMl = Number(localStorage.getItem(STORAGE_KEY) || 0);

const waterBar = document.getElementById('water-bar');
const waterStatus = document.getElementById('water-status');

function renderWater() {
  const pct = Math.min(100, Math.round((waterMl / WATER_GOAL) * 100));
  waterBar.style.width = `${pct}%`;
  waterStatus.textContent = `${waterMl} ml / ${WATER_GOAL} ml (${pct}%)`;
  localStorage.setItem(STORAGE_KEY, String(waterMl));
}

document.querySelectorAll('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => {
    waterMl += Number(btn.getAttribute('data-add'));
    renderWater();
  });
});

document.getElementById('water-reset').addEventListener('click', () => {
  waterMl = 0;
  renderWater();
});

renderWater();
