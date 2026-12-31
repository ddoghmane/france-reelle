
<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import api from "../services/api";

const limite = 20;

const types = [
  { valeur: "COM", label: "Communes" },
  { valeur: "COMD", label: "Communes déléguées" },
  { valeur: "COMA", label: "Communes associées" },
  { valeur: "ARM", label: "Arrondissements municipaux" },
  { valeur: "", label: "Tous les types" },
];

const communes = ref([]);
const communeActive = ref(null);

const recherche = ref("");
const typeCog = ref("COM");

const page = ref(1);
const total = ref(0);
const totalPages = ref(1);

const chargement = ref(false);
const chargementFiche = ref(false);

const erreur = ref("");
const erreurFiche = ref("");

let temporisateur = null;
let requeteId = 0;
let requeteFicheId = 0;

const debutResultats = computed(() => {
  if (total.value === 0) return 0;
  return (page.value - 1) * limite + 1;
});

const finResultats = computed(() =>
  Math.min(page.value * limite, total.value)
);

function formaterNombre(valeur) {
  if (
    valeur === null ||
    valeur === undefined ||
    !Number.isFinite(Number(valeur))
  ) {
    return "—";
  }

  return Math.round(Number(valeur)).toLocaleString("fr-FR");
}

function libelleType(valeur) {
  return types.find((type) => type.valeur === valeur)?.label || valeur || "—";
}

async function chargerCommunes() {
  const identifiant = ++requeteId;

  chargement.value = true;
  erreur.value = "";

  try {
    const response = await api.get("/communes", {
      params: {
        page: page.value,
        limit: limite,
        typeCog: typeCog.value || undefined,
        recherche: recherche.value.trim() || undefined,
      },
    });

    if (identifiant !== requeteId) return;

    communes.value = response.data.data || [];
    total.value = response.data.pagination?.total || 0;
    totalPages.value = Math.max(
      1,
      response.data.pagination?.totalPages || 1
    );

    if (
      communeActive.value &&
      !communes.value.some(
        (commune) => commune._id === communeActive.value._id
      )
    ) {
      requeteFicheId++;
      communeActive.value = null;
      chargementFiche.value = false;
      erreurFiche.value = "";
    }
  } catch (error) {
    if (identifiant !== requeteId) return;

    erreur.value =
      error.response?.data?.message ||
      "Impossible de charger les communes. Vérifiez que l'API est démarrée.";

    communes.value = [];
    total.value = 0;
    totalPages.value = 1;
  } finally {
    if (identifiant === requeteId) {
      chargement.value = false;
    }
  }
}

async function ouvrirFiche(commune) {
  const identifiant = ++requeteFicheId;

  communeActive.value = commune;
  chargementFiche.value = true;
  erreurFiche.value = "";

  try {
    const response = await api.get(
      `/communes/${encodeURIComponent(commune.code)}`,
      {
        params: {
          typeCog: commune.typeCog,
          territoire: commune.territoire?.code,
        },
      }
    );

    if (identifiant !== requeteFicheId) return;

    communeActive.value = response.data;
  } catch (error) {
    if (identifiant !== requeteFicheId) return;

    erreurFiche.value =
      error.response?.data?.message ||
      "La fiche communale est indisponible.";
  } finally {
    if (identifiant === requeteFicheId) {
      chargementFiche.value = false;
    }
  }
}

function fermerFiche() {
  requeteFicheId++;
  communeActive.value = null;
  chargementFiche.value = false;
  erreurFiche.value = "";
}

function changerPage(nouvellePage) {
  if (
    nouvellePage < 1 ||
    nouvellePage > totalPages.value ||
    chargement.value
  ) {
    return;
  }

  page.value = nouvellePage;
  chargerCommunes();
}

function rechercher() {
  page.value = 1;
  chargerCommunes();
}

watch(recherche, () => {
  clearTimeout(temporisateur);

  temporisateur = setTimeout(() => {
    rechercher();
  }, 350);
});

watch(typeCog, () => {
  page.value = 1;
  chargerCommunes();
});

onMounted(() => {
  chargerCommunes();
});

onBeforeUnmount(() => {
  clearTimeout(temporisateur);
  requeteId++;
  requeteFicheId++;
});
</script>

<template>
  <section class="communes-page">
    <header class="communes-header">
      <div>
        <p class="eyebrow">RÉFÉRENTIEL TERRITORIAL · COG 2026</p>
        <h1>Communes de France</h1>
        <p class="communes-intro">
          Explorez les communes, consultez leurs informations administratives
          et retrouvez leurs caractéristiques territoriales.
        </p>
      </div>

      <div class="communes-total">
        <span>COMMUNES RÉFÉRENCÉES</span>
        <strong>{{ formaterNombre(total) }}</strong>
        <small>Résultats correspondant aux filtres</small>
      </div>
    </header>

    <div class="communes-toolbar">
      <label class="communes-search">
        <span aria-hidden="true">⌕</span>
        <input
          v-model="recherche"
          type="search"
          placeholder="Rechercher un nom ou un code INSEE..."
          aria-label="Rechercher une commune"
        />
      </label>

      <label class="communes-filter">
        <span>TYPE COG</span>
        <select v-model="typeCog">
          <option
            v-for="type in types"
            :key="type.valeur || 'tous'"
            :value="type.valeur"
          >
            {{ type.label }}
          </option>
        </select>
      </label>
    </div>

    <p v-if="erreur" class="communes-error">
      {{ erreur }}
    </p>

    <div class="communes-layout">
      <section class="communes-list-panel">
        <div class="communes-list-heading">
          <div>
            <p class="eyebrow">RÉPERTOIRE</p>
            <h2>Résultats de recherche</h2>
          </div>

          <span class="result-count">
            {{ formaterNombre(total) }} résultat(s)
          </span>
        </div>

        <div v-if="chargement" class="communes-state">
          Chargement des communes...
        </div>

        <div v-else-if="communes.length === 0" class="communes-state">
          Aucune commune ne correspond à votre recherche.
        </div>

        <div v-else class="communes-table-wrap">
          <table class="communes-table">
            <thead>
              <tr>
                <th>Commune</th>
                <th>Code INSEE</th>
                <th>Département</th>
                <th>Type</th>
                <th aria-label="Ouvrir la fiche"></th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="commune in communes"
                :key="commune._id"
                :class="{
                  selected: communeActive?._id === commune._id
                }"
                tabindex="0"
                @click="ouvrirFiche(commune)"
                @keydown.enter="ouvrirFiche(commune)"
                @keydown.space.prevent="ouvrirFiche(commune)"
              >
                <td>
                  <strong>{{ commune.nom }}</strong>
                  <small>
                    {{ commune.territoire?.nom || "Territoire non précisé" }}
                  </small>
                </td>

                <td class="code-cell">
                  {{ commune.code }}
                </td>

                <td>
                  {{ commune.entiteAdministrative?.nom || "—" }}
                  <small v-if="commune.entiteAdministrative?.code">
                    {{ commune.entiteAdministrative.code }}
                  </small>
                </td>

                <td>
                  <span class="cog-tag">{{ commune.typeCog }}</span>
                </td>

                <td class="open-cell">›</td>
              </tr>
            </tbody>
          </table>
        </div>

        <footer class="communes-pagination">
          <span>
            {{ formaterNombre(debutResultats) }}–{{ formaterNombre(finResultats) }}
            sur {{ formaterNombre(total) }}
          </span>

          <div>
            <button
              :disabled="page <= 1 || chargement"
              @click="changerPage(page - 1)"
            >
              Précédent
            </button>

            <strong>Page {{ page }} / {{ totalPages }}</strong>

            <button
              :disabled="page >= totalPages || chargement"
              @click="changerPage(page + 1)"
            >
              Suivant
            </button>
          </div>
        </footer>
      </section>

      <aside class="commune-detail-panel">
        <template v-if="communeActive">
          <div class="commune-detail-heading">
            <div>
              <p class="eyebrow">FICHE COMMUNALE · COG 2026</p>
              <h2>{{ communeActive.nom }}</h2>
              <p>Code INSEE : {{ communeActive.code }}</p>
            </div>

            <button
              class="close-detail"
              aria-label="Fermer la fiche"
              @click="fermerFiche"
            >
              ×
            </button>
          </div>

          <p v-if="chargementFiche" class="communes-state">
            Chargement de la fiche...
          </p>

          <p v-if="erreurFiche" class="communes-error">
            {{ erreurFiche }}
          </p>

          <div class="detail-items">
            <div>
              <span>TYPE COG</span>
              <strong>{{ libelleType(communeActive.typeCog) }}</strong>
            </div>

            <div>
              <span>DÉPARTEMENT</span>
              <strong>
                {{ communeActive.entiteAdministrative?.nom || "—" }}
              </strong>
            </div>

            <div>
              <span>CODE DÉPARTEMENT</span>
              <strong>
                {{ communeActive.entiteAdministrative?.code || "—" }}
              </strong>
            </div>

            <div>
              <span>RÉGION</span>
              <strong>
                {{ communeActive.entiteAdministrative?.parent?.nom || "—" }}
              </strong>
            </div>

            <div>
              <span>TERRITOIRE</span>
              <strong>
                {{ communeActive.territoire?.nom || "—" }}
              </strong>
            </div>

            <div>
              <span>POPULATION ENREGISTRÉE</span>
              <strong>
                {{ formaterNombre(communeActive.population) }}
              </strong>
            </div>
          </div>

          <p class="detail-source">
            Source administrative :
            {{ communeActive.sourceCog || "COG 2026" }}
          </p>
        </template>

        <div v-else class="detail-empty">
          <span class="detail-empty-icon">⌖</span>
          <p class="eyebrow">EXPLORATION TERRITORIALE</p>
          <h2>Sélectionnez une commune</h2>
          <p>
            Choisissez une commune dans le répertoire pour afficher sa fiche
            administrative et ses informations territoriales.
          </p>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.communes-page {
  display: grid;
  gap: 22px;
  color: var(--text, #f2ead8);
}

.communes-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
}

.communes-header h1 {
  margin: 8px 0;
  font-family: Manrope, sans-serif;
  font-size: clamp(25px, 3vw, 34px);
  letter-spacing: -1.2px;
}

.eyebrow {
  margin: 0;
  color: var(--gold, #e0c084);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.65px;
}

.communes-intro {
  max-width: 650px;
  color: var(--muted, #a59d8d);
  line-height: 1.7;
  font-size: 13px;
}

.communes-total,
.communes-list-panel,
.commune-detail-panel {
  border: 1px solid var(--border, rgba(224, 192, 132, 0.15));
  border-radius: 15px;
  background: var(--panel, rgba(255, 255, 255, 0.025));
}

.communes-total {
  min-width: 205px;
  padding: 18px;
  display: grid;
  gap: 7px;
}

.communes-total span,
.communes-total small,
.detail-items span {
  color: var(--muted, #a59d8d);
  font-size: 9px;
  letter-spacing: 1px;
}

.communes-total strong {
  color: var(--gold, #e0c084);
  font-family: Manrope, sans-serif;
  font-size: 29px;
}

.communes-total small {
  letter-spacing: 0;
}

.communes-toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
}

.communes-search {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 180px;
  padding: 0 15px;
  height: 48px;
  border: 1px solid var(--border, rgba(224, 192, 132, 0.15));
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.025);
  color: var(--gold, #e0c084);
}

.communes-search span {
  font-size: 23px;
}

.communes-search input,
.communes-filter select {
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text, #f2ead8);
  font: inherit;
}

.communes-search input::placeholder {
  color: var(--muted, #a59d8d);
}

.communes-filter {
  display: grid;
  gap: 5px;
  min-width: 210px;
  padding: 8px 12px;
  border: 1px solid var(--border, rgba(224, 192, 132, 0.15));
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.025);
}

.communes-filter span {
  color: var(--gold, #e0c084);
  font-size: 8px;
  letter-spacing: 1px;
}

.communes-filter select {
  font-size: 12px;
}

.communes-filter option {
  color: #1d211e;
}

.communes-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(260px, 0.85fr);
  align-items: start;
  gap: 18px;
}

.communes-list-panel,
.commune-detail-panel {
  min-width: 0;
  overflow: hidden;
}

.communes-list-heading,
.commune-detail-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 19px;
}

.communes-list-heading h2,
.commune-detail-heading h2,
.detail-empty h2 {
  margin: 7px 0 0;
  font-family: Manrope, sans-serif;
  font-size: 17px;
}

.commune-detail-heading p:not(.eyebrow) {
  margin: 7px 0 0;
  color: var(--muted, #a59d8d);
  font-size: 11px;
}

.result-count {
  color: var(--muted, #a59d8d);
  font-size: 11px;
}

.communes-table-wrap {
  overflow-x: auto;
}

.communes-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

.communes-table th {
  padding: 12px 14px;
  color: var(--muted, #a59d8d);
  background: rgba(255, 255, 255, 0.025);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.communes-table td {
  padding: 13px 14px;
  border-top: 1px solid var(--border, rgba(224, 192, 132, 0.1));
  font-size: 11px;
}

.communes-table tbody tr {
  cursor: pointer;
  transition: background 0.18s ease;
}

.communes-table tbody tr:hover,
.communes-table tbody tr:focus-visible {
  outline: none;
  background: rgba(224, 192, 132, 0.07);
}

.communes-table tbody tr.selected {
  background: rgba(224, 192, 132, 0.1);
}

.communes-table td strong {
  display: block;
  font-size: 12px;
  font-weight: 650;
}

.communes-table td small {
  display: block;
  margin-top: 5px;
  color: var(--muted, #a59d8d);
  font-size: 9px;
}

.code-cell {
  font-family: monospace;
  color: var(--gold, #e0c084);
}

.cog-tag {
  display: inline-block;
  padding: 5px 7px;
  border: 1px solid rgba(224, 192, 132, 0.2);
  border-radius: 5px;
  color: var(--gold, #e0c084);
  font-size: 9px;
}

.open-cell {
  color: var(--gold, #e0c084);
  font-size: 20px !important;
  text-align: center;
}

.communes-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 15px 19px;
  border-top: 1px solid var(--border, rgba(224, 192, 132, 0.1));
  color: var(--muted, #a59d8d);
  font-size: 10px;
}

.communes-pagination div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.communes-pagination strong {
  color: var(--text, #f2ead8);
  font-size: 10px;
}

.communes-pagination button {
  padding: 7px 10px;
  border: 1px solid var(--border, rgba(224, 192, 132, 0.2));
  border-radius: 6px;
  background: transparent;
  color: var(--text, #f2ead8);
  font: inherit;
  cursor: pointer;
}

.communes-pagination button:hover:not(:disabled) {
  border-color: var(--gold, #e0c084);
  color: var(--gold, #e0c084);
}

.communes-pagination button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.communes-state {
  padding: 35px 20px;
  color: var(--muted, #a59d8d);
  text-align: center;
  font-size: 12px;
}

.communes-error {
  margin: 0;
  padding: 12px 15px;
  border: 1px solid rgba(220, 100, 100, 0.25);
  border-radius: 8px;
  background: rgba(180, 60, 60, 0.08);
  color: #e6a3a3;
  font-size: 12px;
}

.commune-detail-panel {
  min-height: 330px;
}

.close-detail {
  width: 30px;
  height: 30px;
  border: 1px solid var(--border, rgba(224, 192, 132, 0.2));
  border-radius: 7px;
  background: transparent;
  color: var(--muted, #a59d8d);
  font-size: 20px;
  cursor: pointer;
}

.close-detail:hover {
  color: var(--gold, #e0c084);
  border-color: var(--gold, #e0c084);
}

.detail-items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin: 0 19px;
  border: 1px solid var(--border, rgba(224, 192, 132, 0.1));
  border-radius: 9px;
  overflow: hidden;
  background: var(--border, rgba(224, 192, 132, 0.1));
}

.detail-items div {
  display: grid;
  gap: 7px;
  padding: 13px 11px;
  background: var(--panel, #171c19);
}

.detail-items strong {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
}

.detail-source {
  margin: 17px 19px;
  color: var(--muted, #a59d8d);
  font-size: 10px;
  line-height: 1.6;
}

.detail-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-height: 330px;
  padding: 25px;
}

.detail-empty-icon {
  margin-bottom: 20px;
  color: var(--gold, #e0c084);
  font-size: 29px;
}

.detail-empty h2 {
  margin-top: 10px;
}

.detail-empty > p:last-child {
  max-width: 300px;
  color: var(--muted, #a59d8d);
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 1050px) {
  .communes-layout {
    grid-template-columns: 1fr;
  }

  .commune-detail-panel {
    min-height: 0;
  }

  .detail-empty {
    min-height: 230px;
  }
}

@media (max-width: 650px) {
  .communes-header {
    flex-direction: column;
  }

  .communes-total {
    width: 100%;
    box-sizing: border-box;
  }

  .communes-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .communes-filter {
    min-width: 0;
  }

  .communes-list-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .communes-pagination {
    align-items: flex-start;
    flex-direction: column;
  }

  .communes-pagination div {
    width: 100%;
    justify-content: space-between;
  }

  .detail-items {
    grid-template-columns: 1fr;
  }
}
</style>
