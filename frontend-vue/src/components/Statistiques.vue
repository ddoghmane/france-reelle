<template>
  <main class="statistics-page">
    <header class="page-header">
      <div>
        <span class="eyebrow">FRANCE RÉELLE · OBSERVATOIRE</span>
        <h1>Statistiques territoriales</h1>
        <p>Indicateurs démographiques et économiques à l'échelle nationale et régionale.</p>
      </div>
      <span class="year-badge">INSEE · 2023</span>
    </header>

    <div v-if="chargementNational" class="state-message">
      Chargement des statistiques nationales...
    </div>

    <div v-else-if="erreurNational" class="state-message error">
      {{ erreurNational }}
      <button class="secondary-button" @click="chargerDonnees">Réessayer</button>
    </div>

    <template v-else-if="national">
      <section class="section-block">
        <div class="section-heading">
          <div>
            <span class="eyebrow">INDICATEURS NATIONAUX</span>
            <h2>Vue d'ensemble de la France</h2>
          </div>
          <span class="data-count">
            {{ formaterNombre(national.nombreEntrees) }} communes statistiques
          </span>
        </div>

        <div class="national-grid">
          <article class="stat-card featured">
            <span class="stat-label">Population totale</span>
            <strong>{{ formaterNombre(national.population?.totale) }}</strong>
            <span class="stat-foot">Habitants recensés</span>
          </article>

          <article class="stat-card">
            <span class="stat-label">Population active</span>
            <strong>{{ formaterNombre(national.emploi?.populationActive15a64) }}</strong>
            <span class="stat-foot">15 à 64 ans</span>
          </article>

          <article class="stat-card">
            <span class="stat-label">Taux de chômage</span>
            <strong>{{ formaterPourcentage(national.emploi?.tauxChomage15a64Pct) }}</strong>
            <span class="stat-foot">15 à 64 ans</span>
          </article>

          <article class="stat-card">
            <span class="stat-label">Étudiants</span>
            <strong>{{ formaterNombre(national.emploi?.elevesEtudiantsStagiaires15Plus) }}</strong>
            <span class="stat-foot">15 ans et plus</span>
          </article>
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <div>
            <span class="eyebrow">DÉMOGRAPHIE</span>
            <h2>Répartition par âge</h2>
          </div>
        </div>

        <div class="age-panel">
          <div
            v-for="tranche in tranchesAge"
            :key="tranche.cle"
            class="age-item"
          >
            <div class="age-top">
              <span>{{ tranche.nom }}</span>
              <strong>{{ formaterNombre(national.population?.[tranche.cle]) }}</strong>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{ width: pourcentageAge(tranche.cle) + '%' }"
              ></div>
            </div>
            <span class="age-percentage">
              {{ calculerPartAge(tranche.cle) }}
            </span>
          </div>
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <div>
            <span class="eyebrow">COMPARAISON TERRITORIALE</span>
            <h2>Classement des régions</h2>
            <p>Comparaison des indicateurs disponibles pour les régions métropolitaines.</p>
          </div>
          <button class="secondary-button" @click="chargerRegions">
            Actualiser
          </button>
        </div>

        <div v-if="chargementRegions" class="state-message">
          Chargement des statistiques régionales...
        </div>

        <div v-else-if="erreurRegions" class="state-message error">
          {{ erreurRegions }}
        </div>

        <div v-else-if="regionsAvecStatistiques.length" class="table-container">
          <table>
            <thead>
              <tr>
                <th>Région</th>
                <th>Population</th>
                <th>Actifs</th>
                <th>Chômage</th>
                <th>Étudiants</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="region in regionsAvecStatistiques"
                :key="region.code"
              >
                <td>
                  <strong>{{ region.nom }}</strong>
                  <span class="region-code">{{ region.code }}</span>
                </td>
                <td>{{ formaterNombre(region.population) }}</td>
                <td>{{ formaterNombre(region.actifs) }}</td>
                <td>
                  <span class="rate-value">
                    {{ formaterPourcentage(region.chomage) }}
                  </span>
                </td>
                <td>{{ formaterNombre(region.etudiants) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else class="empty-message">
          Aucune statistique régionale disponible.
        </p>

        <p class="source-note">
          Les régions sans données statistiques ne sont pas affichées dans ce classement.
          Les territoires ultramarins absents de la source ne sont pas assimilés à des valeurs nulles.
        </p>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <div>
            <span class="eyebrow">ACTIVITÉ ÉCONOMIQUE</span>
            <h2>Indicateurs de l'emploi</h2>
          </div>
        </div>

        <div class="employment-grid">
          <article class="employment-card">
            <span>Population active</span>
            <strong>{{ formaterNombre(national.emploi?.populationActive15a64) }}</strong>
            <p>Personnes âgées de 15 à 64 ans</p>
          </article>

          <article class="employment-card">
            <span>Chômeurs</span>
            <strong>{{ formaterNombre(national.emploi?.chomeurs15a64) }}</strong>
            <p>Personnes âgées de 15 à 64 ans</p>
          </article>

          <article class="employment-card">
            <span>Actifs occupés</span>
            <strong>{{ formaterNombre(national.emploi?.actifsOccupes15a64) }}</strong>
            <p>Personnes âgées de 15 à 64 ans</p>
          </article>
        </div>
      </section>

      <footer class="page-footer">
        Sources : INSEE, recensement de la population 2023 et indicateurs emploi 2023.
        Les données sont présentées sous forme arrondie.
      </footer>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../services/api";

const national = ref(null);
const regions = ref([]);

const chargementNational = ref(false);
const chargementRegions = ref(false);

const erreurNational = ref("");
const erreurRegions = ref("");

const tranchesAge = [
  { cle: "moins15Ans", nom: "Moins de 15 ans" },
  { cle: "de15a24Ans", nom: "15 à 24 ans" },
  { cle: "de25a39Ans", nom: "25 à 39 ans" },
  { cle: "de40a54Ans", nom: "40 à 54 ans" },
  { cle: "de55a64Ans", nom: "55 à 64 ans" },
  { cle: "de65a79Ans", nom: "65 à 79 ans" },
  { cle: "plus80Ans", nom: "80 ans et plus" }
];

const regionsAvecStatistiques = computed(() =>
  regions.value
    .filter((region) => region.statistiques)
    .sort((a, b) => (b.population || 0) - (a.population || 0))
);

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

function calculerPartAge(cle) {
  const total = Number(national.value?.population?.totale);
  const valeur = Number(national.value?.population?.[cle]);

  if (!total || !Number.isFinite(valeur)) return "—";

  return `${((valeur / total) * 100).toLocaleString("fr-FR", {
    maximumFractionDigits: 1
  })} %`;
}

function pourcentageAge(cle) {
  const total = Number(national.value?.population?.totale);
  const valeur = Number(national.value?.population?.[cle]);

  if (!total || !Number.isFinite(valeur)) return 0;

  return Math.max(0, Math.min(100, (valeur / total) * 100));
}

function extraireListe(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.entites)) return payload.entites;
  if (Array.isArray(payload?.resultats)) return payload.resultats;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

async function chargerNational() {
  chargementNational.value = true;
  erreurNational.value = "";

  try {
    const reponse = await api.get("/statistiques", {
      params: {
        annee: 2023,
        typeCog: "COM"
      }
    });

    national.value = reponse.data?.statistiques ?? null;

    if (!national.value) {
      erreurNational.value = "Les statistiques nationales sont indisponibles.";
    }
  } catch (erreur) {
    console.error("Erreur statistiques nationales :", erreur);
    erreurNational.value = "Impossible de charger les statistiques nationales.";
  } finally {
    chargementNational.value = false;
  }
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

    const liste = extraireListe(reponse.data)
      .filter((region) => region.code && region.nom);

    const resultats = await Promise.allSettled(
      liste.map(async (region) => {
        const reponseStatistiques = await api.get(
          `/statistiques/region/${encodeURIComponent(region.code)}`,
          { params: { annee: 2023 } }
        );

        const statistiques = reponseStatistiques.data?.statistiques;

        if (!statistiques) {
          throw new Error("Statistiques indisponibles");
        }

        return {
          code: region.code,
          nom: region.nom,
          statistiques,
          population: statistiques.population?.totale ?? null,
          actifs: statistiques.emploi?.populationActive15a64 ?? null,
          chomage: statistiques.emploi?.tauxChomage15a64Pct ?? null,
          etudiants:
            statistiques.emploi?.elevesEtudiantsStagiaires15Plus ?? null
        };
      })
    );

    regions.value = resultats
      .filter((resultat) => resultat.status === "fulfilled")
      .map((resultat) => resultat.value);

    if (!regions.value.length) {
      erreurRegions.value = "Aucune donnée régionale n'a pu être chargée.";
    }

    const echecs = resultats.filter((resultat) => resultat.status === "rejected");

    if (echecs.length) {
      console.warn(`${echecs.length} région(s) sans statistiques disponibles.`);
    }
  } catch (erreur) {
    console.error("Erreur chargement régions :", erreur);
    erreurRegions.value = "Impossible de charger la liste des régions.";
  } finally {
    chargementRegions.value = false;
  }
}

async function chargerDonnees() {
  await chargerNational();
  await chargerRegions();
}

onMounted(chargerDonnees);
</script>

<style scoped>
.statistics-page {
  min-height: 100%;
  padding: 28px;
  color: #f2ead8;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 32px;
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
.section-heading p {
  margin: 0;
  color: #9da99e;
  font-size: 13px;
  line-height: 1.6;
}

.year-badge {
  flex-shrink: 0;
  padding: 9px 13px;
  border: 1px solid #55462d;
  border-radius: 9px;
  color: #e0c084;
  background: #211e17;
  font-size: 12px;
}

.section-block {
  margin-bottom: 32px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 15px;
  margin-bottom: 17px;
}

.section-heading h2 {
  margin: 7px 0;
  font-size: 20px;
}

.data-count {
  color: #a8b3a8;
  font-size: 11px;
}

.national-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.stat-card,
.employment-card {
  padding: 20px;
  background: #171f19;
  border: 1px solid #2b382e;
  border-radius: 12px;
  min-width: 0;
}

.stat-card.featured {
  border-color: #80683f;
  background: linear-gradient(145deg, #25271e, #171f19);
}

.stat-label,
.stat-foot {
  display: block;
  color: #aab5aa;
  font-size: 11px;
  line-height: 1.5;
}

.stat-card strong {
  display: block;
  margin: 14px 0 9px;
  color: #e5c486;
  font-size: clamp(20px, 2.2vw, 29px);
  overflow-wrap: anywhere;
}

.age-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 28px;
  padding: 22px;
  border: 1px solid #2b382e;
  border-radius: 12px;
  background: #171f19;
}

.age-item {
  min-width: 0;
}

.age-top {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 9px;
  color: #c7d0c7;
  font-size: 12px;
}

.age-top strong {
  color: #e0c084;
  white-space: nowrap;
}

.bar-track {
  height: 9px;
  border-radius: 20px;
  background: #29352b;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #94703b, #e0c084);
}

.age-percentage {
  display: block;
  margin-top: 5px;
  color: #89968b;
  text-align: right;
  font-size: 10px;
}

.table-container {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #2b382e;
  border-radius: 12px;
  background: #171f19;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 680px;
}

th,
td {
  padding: 15px 16px;
  text-align: left;
  border-bottom: 1px solid #2b382e;
  font-size: 12px;
  white-space: nowrap;
}

th {
  color: #d6ae69;
  background: #202920;
  font-size: 10px;
  letter-spacing: 0.7px;
  text-transform: uppercase;
}

td {
  color: #cbd4ca;
}

tbody tr:hover {
  background: #202b22;
}

tbody tr:last-child td {
  border-bottom: 0;
}

td strong {
  display: block;
  color: #eee7d9;
}

.region-code {
  display: block;
  margin-top: 4px;
  color: #8d998e;
  font-size: 10px;
}

.rate-value {
  color: #e0c084;
  font-weight: 700;
}

.employment-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.employment-card span {
  color: #aab5aa;
  font-size: 12px;
}

.employment-card strong {
  display: block;
  margin: 13px 0 8px;
  color: #e5c486;
  font-size: clamp(20px, 2.2vw, 27px);
  overflow-wrap: anywhere;
}

.employment-card p {
  margin: 0;
  color: #89968b;
  font-size: 11px;
}

.secondary-button {
  padding: 9px 14px;
  border: 1px solid #806b45;
  border-radius: 8px;
  color: #e0c084;
  background: #24251d;
  cursor: pointer;
}

.secondary-button:hover {
  background: #343021;
}

.state-message,
.empty-message {
  padding: 24px;
  color: #aab5aa;
  text-align: center;
}

.error {
  color: #e5a19a;
}

.source-note,
.page-footer {
  margin-top: 15px;
  color: #829084;
  font-size: 11px;
  line-height: 1.7;
}

.page-footer {
  padding: 17px 0;
  border-top: 1px solid #2b382e;
}

@media (max-width: 1000px) {
  .national-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .statistics-page {
    padding: 16px;
  }

  .page-header,
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .age-panel {
    grid-template-columns: 1fr;
  }

  .employment-grid {
    grid-template-columns: 1fr;
  }
}
</style>
