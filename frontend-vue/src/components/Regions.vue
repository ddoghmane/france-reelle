<template>
  <main class="regions-page">
    <header class="page-header">
      <div>
        <span class="eyebrow">FRANCE RÉELLE · TERRITOIRES</span>
        <h1>Explorer les régions</h1>
        <p>Découvrez les indicateurs démographiques et économiques des régions françaises.</p>
      </div>
      <span class="year-badge">Données INSEE · 2023</span>
    </header>

    <div v-if="chargementRegions" class="state-message">
      Chargement des régions...
    </div>

    <div v-else-if="erreurRegions" class="state-message error">
      {{ erreurRegions }}
      <button class="secondary-button" @click="chargerRegions">Réessayer</button>
    </div>

    <template v-else>
      <section class="regions-layout">
        <aside class="regions-list">
          <div class="section-heading">
            <h2>Régions françaises</h2>
            <span>{{ regions.length }}</span>
          </div>

          <button
            v-for="region in regions"
            :key="region.code"
            class="region-item"
            :class="{ active: regionSelectionnee?.code === region.code }"
            @click="selectionnerRegion(region)"
          >
            <span class="region-name">{{ region.nom }}</span>
            <span class="region-code">{{ region.code }}</span>
          </button>

          <p v-if="!regions.length" class="empty-message">
            Aucune région disponible.
          </p>
        </aside>

        <section class="region-detail">
          <div v-if="!regionSelectionnee" class="empty-detail">
            <span class="empty-icon">◇</span>
            <h2>Sélectionnez une région</h2>
            <p>Choisissez une région dans la liste pour consulter ses indicateurs.</p>
          </div>

          <template v-else>
            <div class="detail-header">
              <div>
                <span class="eyebrow">FICHE TERRITORIALE</span>
                <h2>{{ regionSelectionnee.nom }}</h2>
                <p>Code régional : {{ regionSelectionnee.code }}</p>
              </div>
              <span class="year-badge">2023</span>
            </div>

            <div v-if="chargementStatistiques" class="state-message">
              Chargement des indicateurs...
            </div>

            <div v-else-if="erreurStatistiques" class="state-message error">
              {{ erreurStatistiques }}
              <button class="secondary-button" @click="chargerStatistiquesRegion">
                Réessayer
              </button>
            </div>

            <template v-else-if="statistiques">
              <div class="metrics-grid">
                <article class="metric-card">
                  <span class="metric-label">Population totale</span>
                  <strong>{{ formaterNombre(statistiques.population?.totale) }}</strong>
                  <span class="metric-description">Habitants</span>
                </article>

                <article class="metric-card">
                  <span class="metric-label">Communes référencées</span>
                  <strong>{{ formaterNombre(nombreCommunes) }}</strong>
                  <span class="metric-description">Dans les statistiques disponibles</span>
                </article>

                <article class="metric-card">
                  <span class="metric-label">Population active</span>
                  <strong>{{ formaterNombre(statistiques.emploi?.populationActive15a64) }}</strong>
                  <span class="metric-description">De 15 à 64 ans</span>
                </article>

                <article class="metric-card">
                  <span class="metric-label">Taux de chômage</span>
                  <strong>{{ formaterPourcentage(statistiques.emploi?.tauxChomage15a64Pct) }}</strong>
                  <span class="metric-description">Actifs de 15 à 64 ans</span>
                </article>

                <article class="metric-card">
                  <span class="metric-label">Étudiants</span>
                  <strong>{{ formaterNombre(statistiques.emploi?.elevesEtudiantsStagiaires15Plus) }}</strong>
                  <span class="metric-description">Élèves, étudiants et stagiaires de 15 ans et plus</span>
                </article>

                <article class="metric-card">
                  <span class="metric-label">Actifs occupés</span>
                  <strong>{{ formaterNombre(statistiques.emploi?.actifsOccupes15a64) }}</strong>
                  <span class="metric-description">De 15 à 64 ans</span>
                </article>
              </div>

              <section class="population-section">
                <div class="section-heading">
                  <h3>Répartition de la population par âge</h3>
                  <span>INSEE 2023</span>
                </div>

                <div
                  v-for="tranche in tranchesAge"
                  :key="tranche.cle"
                  class="age-row"
                >
                  <div class="age-label">
                    <span>{{ tranche.nom }}</span>
                    <strong>{{ formaterNombre(statistiques.population?.[tranche.cle]) }}</strong>
                  </div>
                  <div class="age-track">
                    <div
                      class="age-fill"
                      :style="{ width: largeurTranche(tranche.cle) + '%' }"
                    ></div>
                  </div>
                </div>
              </section>

              <p class="source-note">
                Source : INSEE, recensement de la population et indicateurs emploi 2023.
                Les valeurs affichées sont arrondies pour la lecture.
              </p>
            </template>

            <div v-else class="empty-message">
              Aucune statistique disponible pour cette région.
            </div>
          </template>
        </section>
      </section>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../services/api";

const regions = ref([]);
const regionSelectionnee = ref(null);
const statistiques = ref(null);
const nombreCommunes = ref(null);

const chargementRegions = ref(false);
const chargementStatistiques = ref(false);
const erreurRegions = ref("");
const erreurStatistiques = ref("");

const tranchesAge = [
  { cle: "moins15Ans", nom: "Moins de 15 ans" },
  { cle: "de15a24Ans", nom: "15 à 24 ans" },
  { cle: "de25a39Ans", nom: "25 à 39 ans" },
  { cle: "de40a54Ans", nom: "40 à 54 ans" },
  { cle: "de55a64Ans", nom: "55 à 64 ans" },
  { cle: "de65a79Ans", nom: "65 à 79 ans" },
  { cle: "plus80Ans", nom: "80 ans et plus" }
];

const populationMax = computed(() => {
  if (!statistiques.value?.population) return 0;

  return Math.max(
    0,
    ...tranchesAge.map((tranche) =>
      Number(statistiques.value.population[tranche.cle]) || 0
    )
  );
});

function formaterNombre(valeur) {
  if (valeur === null || valeur === undefined || !Number.isFinite(Number(valeur))) {
    return "—";
  }

  return Math.round(Number(valeur)).toLocaleString("fr-FR");
}

function formaterPourcentage(valeur) {
  if (valeur === null || valeur === undefined || !Number.isFinite(Number(valeur))) {
    return "—";
  }

  return `${Number(valeur).toLocaleString("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })} %`;
}

function largeurTranche(cle) {
  const valeur = Number(statistiques.value?.population?.[cle]) || 0;

  if (!populationMax.value) return 0;

  return Math.max(0, (valeur / populationMax.value) * 100);
}

function extraireListe(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.entites)) return payload.entites;
  if (Array.isArray(payload?.resultats)) return payload.resultats;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

async function chargerRegions() {
  chargementRegions.value = true;
  erreurRegions.value = "";

  try {
    const reponse = await api.get("/entites-administratives", {
      params: {
        type: "region",
        territoire: "METROPOLE",
        limit: 100
      }
    });

    regions.value = extraireListe(reponse.data)
      .filter((region) => region.code && region.nom)
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

    if (!regions.value.length) {
      erreurRegions.value = "Aucune région n'a été retournée par l'API.";
      return;
    }

    if (!regionSelectionnee.value) {
      await selectionnerRegion(regions.value[0]);
    }
  } catch (erreur) {
    console.error("Erreur chargement régions :", erreur);
    erreurRegions.value = "Impossible de charger les régions. Vérifiez que le backend est démarré.";
  } finally {
    chargementRegions.value = false;
  }
}

async function selectionnerRegion(region) {
  regionSelectionnee.value = region;
  await chargerStatistiquesRegion();
}

async function chargerStatistiquesRegion() {
  if (!regionSelectionnee.value?.code) return;

  const code = regionSelectionnee.value.code;

  chargementStatistiques.value = true;
  erreurStatistiques.value = "";
  statistiques.value = null;
  nombreCommunes.value = null;

  try {
    const reponse = await api.get(`/statistiques/region/${encodeURIComponent(code)}`, {
      params: { annee: 2023 }
    });

    statistiques.value = reponse.data?.statistiques ?? null;
    nombreCommunes.value = reponse.data?.nombreCommunesReferencees ?? null;

    if (!statistiques.value) {
      erreurStatistiques.value = "Les statistiques de cette région sont indisponibles.";
    }
  } catch (erreur) {
    console.error("Erreur statistiques région :", erreur);
    erreurStatistiques.value =
      erreur.response?.status === 404
        ? "Aucune statistique disponible pour cette région en 2023."
        : "Impossible de charger les statistiques de cette région.";
  } finally {
    chargementStatistiques.value = false;
  }
}

onMounted(chargerRegions);
</script>

<style scoped>
.regions-page {
  color: #f2ead8;
  padding: 28px;
  min-height: 100%;
}

.page-header,
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 28px;
}

.eyebrow {
  color: #d6ae69;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.8px;
}

.page-header h1 {
  margin: 9px 0;
  font-size: clamp(26px, 3vw, 36px);
}

.page-header p,
.detail-header p {
  color: #9da99e;
  margin: 0;
  line-height: 1.6;
}

.year-badge {
  flex-shrink: 0;
  border: 1px solid #55462d;
  background: #211e17;
  color: #e0c084;
  padding: 9px 13px;
  border-radius: 9px;
  font-size: 12px;
}

.regions-layout {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  gap: 20px;
}

.regions-list,
.region-detail {
  background: #171f19;
  border: 1px solid #2b382e;
  border-radius: 14px;
  padding: 20px;
  min-width: 0;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.section-heading h2,
.section-heading h3 {
  font-size: 15px;
  margin: 0;
}

.section-heading span {
  color: #d6ae69;
  font-size: 12px;
}

.region-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 10px;
  padding: 13px 12px;
  margin: 4px 0;
  border: 1px solid transparent;
  border-radius: 9px;
  color: #dce3da;
  background: transparent;
  cursor: pointer;
  text-align: left;
  transition: 0.2s ease;
}

.region-item:hover {
  background: #202b22;
  border-color: #354638;
}

.region-item.active {
  background: #2a2a20;
  border-color: #b18b4e;
  color: #f0d39b;
}

.region-name {
  font-size: 13px;
  font-weight: 600;
}

.region-code {
  color: #a9a28d;
  font-size: 11px;
}

.detail-header {
  margin-bottom: 22px;
}

.detail-header h2 {
  margin: 8px 0;
  font-size: 25px;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 13px;
}

.metric-card {
  padding: 17px;
  background: #1d2820;
  border: 1px solid #303e32;
  border-radius: 11px;
  min-width: 0;
}

.metric-label,
.metric-description {
  display: block;
  color: #aab5aa;
  font-size: 11px;
  line-height: 1.5;
}

.metric-card strong {
  display: block;
  color: #e5c486;
  font-size: clamp(19px, 2vw, 25px);
  margin: 10px 0 7px;
  overflow-wrap: anywhere;
}

.population-section {
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px solid #2b382e;
}

.age-row {
  margin: 15px 0;
}

.age-label {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 7px;
  color: #c5cec5;
  font-size: 12px;
}

.age-label strong {
  color: #e0c084;
}

.age-track {
  height: 8px;
  border-radius: 20px;
  overflow: hidden;
  background: #29352b;
}

.age-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #94703b, #e0c084);
}

.source-note {
  margin-top: 22px;
  color: #829084;
  font-size: 11px;
  line-height: 1.6;
}

.state-message,
.empty-message,
.empty-detail {
  color: #aab5aa;
  padding: 24px;
  text-align: center;
}

.empty-detail {
  padding: 70px 20px;
}

.empty-detail h2 {
  color: #e9e3d5;
  font-size: 19px;
}

.empty-detail p {
  font-size: 13px;
}

.empty-icon {
  color: #d6ae69;
  font-size: 35px;
}

.error {
  color: #e5a19a;
}

.secondary-button {
  display: block;
  margin: 14px auto 0;
  padding: 9px 14px;
  border: 1px solid #806b45;
  border-radius: 8px;
  color: #e0c084;
  background: #24251d;
  cursor: pointer;
}

@media (max-width: 900px) {
  .regions-layout {
    grid-template-columns: 1fr;
  }

  .regions-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3px 8px;
  }

  .regions-list .section-heading {
    grid-column: 1 / -1;
  }
}

@media (max-width: 600px) {
  .regions-page {
    padding: 16px;
  }

  .page-header,
  .detail-header {
    flex-direction: column;
  }

  .regions-list {
    grid-template-columns: 1fr;
  }

  .metrics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-card {
    padding: 12px;
  }
}
</style>
