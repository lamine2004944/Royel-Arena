(function () {
  const list = document.getElementById('reservation-list');
  const tabs = document.querySelectorAll('.tab');
  const emptyMessage = document.getElementById('empty-message');

  let reservations = [];
  let filtre = 'upcoming';

  const ICONES = {
    football: '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7l3 2.2-1.1 3.6h-3.8L9 9.2z"/></svg>',
    padel: '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="1.5"><ellipse cx="10" cy="10" rx="6" ry="7"/><path d="M14.5 14.5L20 20"/></svg>'
  };

  function esc(texte) {
    const d = document.createElement('div');
    d.textContent = texte;
    return d.innerHTML;
  }

  function dateFr(iso) {
    const s = new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function carte(r) {
    const sport = r.sport.toLowerCase();
    const terminee = r.statut !== 'upcoming';

    let badge = '<span class="badge badge--ok">✓ CONFIRMÉE</span>';
    if (r.statut === 'past') badge = '<span class="badge badge--muted">TERMINÉE</span>';
    if (r.statut === 'cancelled') badge = '<span class="badge badge--muted">ANNULÉE</span>';

    let actions = '';
    if (r.statut === 'upcoming') {
      actions = r.annulable
        ? `<button class="btn--ghost" data-action="cancel">ANNULER</button>
           <span class="note">Annulation gratuite jusqu'à 24h avant</span>`
        : `<span class="note">Annulation impossible à moins de 24h du créneau</span>`;
    } else if (r.statut === 'past') {
      actions = `<a href="reservation.html" class="btn--outline">RÉSERVER À NOUVEAU</a>`;
    }

    return `
      <article class="resa-card ${terminee ? 'resa-card--past' : ''}" data-status="${r.statut}" data-id="${r.id}">
        <div class="resa-visual resa-visual--${esc(sport)}" aria-hidden="true">${ICONES[sport] || ''}</div>
        <div class="resa-info">
          <div class="badges">
            <span class="badge badge--sport">${esc(r.sport.toUpperCase())}</span>
            ${badge}
          </div>
          <h2 class="resa-title">TERRAIN ${esc(r.terrain.toUpperCase())}</h2>
          <ul class="resa-meta">
            <li>${dateFr(r.date)}</li>
            <li>${r.debut} - ${r.fin}</li>
            <li>${r.capacite} joueurs</li>
            <li>${esc(String(r.prix))} €</li>
          </ul>
        </div>
        <div class="resa-actions">${actions}</div>
      </article>`;
  }

  function afficher() {
    const visibles = reservations.filter(r => r.statut === filtre);
    list.innerHTML = visibles.map(carte).join('');
    emptyMessage.hidden = visibles.length > 0;

    tabs.forEach(tab => {
      const actif = tab.dataset.filter === filtre;
      tab.classList.toggle('is-active', actif);
      tab.setAttribute('aria-selected', String(actif));
    });
  }

  async function charger() {
    try {
      const reponse = await fetch('../../model/mes_reservations.php');
      const resultat = await reponse.json();

      if (!resultat.succes) {
        window.location.href = 'connexion.html';
        return;
      }

      reservations = resultat.reservations;
      document.getElementById('count-upcoming').textContent = resultat.stats.prochaines;
      document.getElementById('count-played').textContent = resultat.stats.jouees;
      document.getElementById('favorite').textContent =
        resultat.stats.favori ? resultat.stats.favori.toUpperCase() : '-';
      afficher();
    } catch (e) {
      list.innerHTML = '<p class="empty">Erreur de communication avec le serveur.</p>';
    }
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filtre = tab.dataset.filter;
      afficher();
    });
  });

  list.addEventListener('click', async (event) => {
    const bouton = event.target.closest('[data-action="cancel"]');
    if (!bouton) return;

    const id = bouton.closest('.resa-card').dataset.id;
    if (!window.confirm("Annuler cette réservation ?")) return;

    const donnees = new FormData();
    donnees.append('id_reservation', id);

    try {
      const reponse = await fetch('../../model/annuler.php', { method: 'POST', body: donnees });
      const resultat = await reponse.json();
      if (!resultat.succes) window.alert(resultat.message);
      charger();   // recharge la liste et les chiffres
    } catch (e) {
      window.alert('Erreur de communication avec le serveur.');
    }
  });

  charger();
})();