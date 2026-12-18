const state = {
  sport: 'football',
  date: null,
  slot: null,
  creneaux: {},
  capacite: null,
  prix: null,
  chargement: false,
  erreur: ''
};

const SLOTS = {
  'MATIN': ['08:00', '09:00', '10:00', '11:00'],
  'APRÈS-MIDI': ['12:00', '13:00', '14:00', '15:00'],
  'SOIR': ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00']
};

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const today = new Date();
today.setHours(0, 0, 0, 0);
let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);

function toISO(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function estDisponible(time) {
  return !!(state.creneaux[time] && state.creneaux[time].disponible);
}

// ----- Appel au serveur : créneaux libres -----
async function chargerCreneaux() {
  state.creneaux = {};
  state.erreur = '';

  if (!state.date) {
    renderAll();
    return;
  }

  state.chargement = true;
  renderAll();

  try {
    const url = `../../model/disponibilites.php?sport=${state.sport}&date=${toISO(state.date)}`;
    const reponse = await fetch(url);
    const resultat = await reponse.json();

    if (resultat.succes) {
      resultat.creneaux.forEach(c => { state.creneaux[c.debut] = c; });
      state.capacite = resultat.capacite;
      state.prix = resultat.prix;
    } else {
      state.erreur = resultat.message;
    }
  } catch (e) {
    state.erreur = 'Erreur de communication avec le serveur.';
  }

  state.chargement = false;
  if (state.slot && !estDisponible(state.slot)) state.slot = null;
  renderAll();
}

// ----- Sport -----
document.querySelectorAll('.sport-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.sport-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    state.sport = card.dataset.sport;
    state.slot = null;
    state.capacite = null;
    chargerCreneaux();
  });
});

// ----- Calendrier -----
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

function renderCalendar() {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  document.getElementById('monthLabel').textContent = `${MONTHS[month]} ${year}`;

  const grid = document.getElementById('calGrid');
  grid.innerHTML = DAYS.map(d => `<div class="dow">${d}</div>`).join('');

  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) {
    grid.insertAdjacentHTML('beforeend', '<div></div>');
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const btn = document.createElement('button');
    btn.className = 'day';
    btn.textContent = d;
    btn.disabled = date < today;
    if (state.date && sameDay(date, state.date)) btn.classList.add('selected');

    btn.addEventListener('click', () => {
      state.date = date;
      state.slot = null;
      chargerCreneaux();
    });
    grid.appendChild(btn);
  }
}

document.getElementById('prevMonth').addEventListener('click', () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
});

// ----- Créneaux -----
function renderSlots() {
  const container = document.getElementById('slots');

  if (!state.date) {
    container.innerHTML = `<p class="slots-empty">Choisis d'abord une date pour voir les créneaux.</p>`;
    return;
  }
  if (state.chargement) {
    container.innerHTML = `<p class="slots-empty">Chargement des créneaux...</p>`;
    return;
  }
  if (state.erreur) {
    container.innerHTML = `<p class="slots-empty">${state.erreur}</p>`;
    return;
  }

  container.innerHTML = Object.entries(SLOTS).map(([label, times]) => `
    <div class="slot-group">
      <h4>${label}</h4>
      <div class="slot-list">
        ${times.map(t => {
          const selected = state.slot === t ? 'selected' : '';
          return `<button class="slot ${selected}" data-time="${t}" ${estDisponible(t) ? '' : 'disabled'}>${t}</button>`;
        }).join('')}
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.slot').forEach(btn => {
    btn.addEventListener('click', () => {
      state.slot = btn.dataset.time;
      renderAll();
    });
  });
}

// ----- Infos terrain -----
function renderInfo() {
  let texte = '🏟 Choisis une date pour voir le terrain et son prix.';
  if (state.capacite) {
    texte = `🏟 Terrain entier : ${state.capacite} joueurs • ${state.prix} € l'heure.`;
    if (state.slot && state.creneaux[state.slot]) {
      const n = state.creneaux[state.slot].terrains_libres;
      texte += ` ${n} terrain${n > 1 ? 's' : ''} libre${n > 1 ? 's' : ''} à ${state.slot}.`;
    }
  }
  document.getElementById('playersHint').textContent = texte;
}

// ----- Réservation -----
document.getElementById('btnCheck').addEventListener('click', async () => {
  const feedback = document.getElementById('feedback');

  if (!state.date) { feedback.textContent = 'Merci de choisir une date.'; return; }
  if (!state.slot) { feedback.textContent = 'Merci de choisir un créneau.'; return; }

  const donnees = new FormData();
  donnees.append('sport', state.sport);
  donnees.append('date', toISO(state.date));
  donnees.append('heure_debut', state.slot);

  feedback.textContent = 'Réservation en cours...';

  try {
    const reponse = await fetch('../../model/reserver.php', { method: 'POST', body: donnees });
    const resultat = await reponse.json();

    if (resultat.succes) {
      const dateStr = state.date.toLocaleDateString('fr-FR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
      feedback.textContent =
        `✅ ${resultat.terrain} réservé le ${dateStr} à ${state.slot} (${resultat.capacite} joueurs). Prix : ${resultat.prix} €`;
      state.slot = null;
    } else {
      feedback.textContent = resultat.message;
    }
    chargerCreneaux();
  } catch (e) {
    feedback.textContent = 'Erreur de communication avec le serveur.';
  }
});

function renderAll() {
  renderCalendar();
  renderSlots();
  renderInfo();
}

renderAll();