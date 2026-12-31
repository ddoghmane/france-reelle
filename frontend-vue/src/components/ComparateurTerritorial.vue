<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import api from "../services/api";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

const props = defineProps({
  departements: {
    type: Array,
    default: () => [],
  },
});

const regions = ref([]);
const niveauTerritorial = ref("departement");

const territoiresDisponibles = () =>
  niveauTerritorial.value === "region" ? regions.value : props.departements;

const codeA = ref("");
const codeB = ref("");
const statistiquesA = ref(null);
const statistiquesB = ref(null);
const chargement = ref(false);
const erreur = ref("");
const comparaisonEffectuee = ref(false);
const canvas = ref(null);

let graphique = null;

const nomTerritoire = (code) => {
  const territoire = territoiresDisponibles().find(
    (item) => String(item.code) === String(code)
  );

  return territoire?.nom || territoire?.libelle || code;
};

const reinitialiserComparaison = () => {
  codeA.value = "";
  codeB.value = "";
  statistiquesA.value = null;
  statistiquesB.value = null;
  comparaisonEffectuee.value = false;
  erreur.value = "";
  supprimerGraphique();
};

const formaterNombre = (valeur) => {
  if (valeur === null || valeur === undefined || !Number.isFinite(Number(valeur))) {
    return "—";
  }

  return Math.round(Number(valeur)).toLocaleString("fr-FR");
};

const formaterPourcentage = (valeur) => {
  if (valeur === null || valeur === undefined || !Number.isFinite(Number(valeur))) {
    return "—";
  }

  return `${Number(valeur).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} %`;
};

const formaterEcart = (a, b, pourcentage = false) => {
  if (a === null || a === undefined || b === null || b === undefined) {
    return "—";
  }

  const difference = Number(a) - Number(b);
  const signe = difference > 0 ? "+" : "";

  if (pourcentage) {
    return `${signe}${difference.toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} points`;
  }

  return `${signe}${Math.round(difference).toLocaleString("fr-FR")}`;
};

const indicateurs = [
  {
    label: "Population totale",
    cle: "population.totale",
    format: formaterNombre,
  },
  {
    label: "Population active (15-64 ans)",
    cle: "emploi.populationActive15a64",
    format: formaterNombre,
  },
  {
    label: "Taux de chômage",
    cle: "emploi.tauxChomage15a64Pct",
    format: formaterPourcentage,
    pourcentage: true,
  },
  {
    label: "Élèves et étudiants",
    cle: "emploi.elevesEtudiantsStagiaires15Plus",
    format: formaterNombre,
  },
];

const lireValeur = (objet, chemin) => {
  return chemin.split(".").reduce(
    (valeur, cle) => valeur?.[cle],
    objet
  );
};

const supprimerGraphique = () => {
  if (graphique) {
    graphique.destroy();
    graphique = null;
  }
};

const afficherGraphique = async () => {
  await nextTick();

  if (!canvas.value || !statistiquesA.value || !statistiquesB.value) {
    return;
  }

  supprimerGraphique();

  graphique = new Chart(canvas.value, {
    type: "bar",
    data: {
      labels: ["Population", "Population active", "Étudiants"],
      datasets: [
        {
          label: nomTerritoire(codeA.value),
          data: [
            statistiquesA.value.population?.totale ?? 0,
            statistiquesA.value.emploi?.populationActive15a64 ?? 0,
            statistiquesA.value.emploi?.elevesEtudiantsStagiaires15Plus ?? 0,
          ],
          backgroundColor: "rgba(224, 192, 132, 0.85)",
          borderRadius: 6,
        },
        {
          label: nomTerritoire(codeB.value),
          data: [
            statistiquesB.value.population?.totale ?? 0,
            statistiquesB.value.emploi?.populationActive15a64 ?? 0,
            statistiquesB.value.emploi?.elevesEtudiantsStagiaires15Plus ?? 0,
          ],
          backgroundColor: "rgba(104, 151, 129, 0.85)",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#e8e2d6",
          },
        },
        tooltip: {
          callbacks: {
            label: (context) =>
              `${context.dataset.label} : ${formaterNombre(context.raw)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#b9b2a5" },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: "#b9b2a5",
            callback: (valeur) =>
              Number(valeur).toLocaleString("fr-FR"),
          },
          grid: {
            color: "rgba(255,255,255,0.08)",
          },
        },
      },
    },
  });
};

const comparer = async () => {
  erreur.value = "";
  comparaisonEffectuee.value = false;
  statistiquesA.value = null;
  statistiquesB.value = null;

  supprimerGraphique();

  const type = niveauTerritorial.value;
  const libelle = type === "region" ? "régions" : "départements";

  if (!codeA.value || !codeB.value) {
    erreur.value = `Sélectionne deux ${libelle}.`;
    return;
  }

  if (codeA.value === codeB.value) {
    erreur.value = `Sélectionne deux ${libelle} différents.`;
    return;
  }

  chargement.value = true;

  try {
    const [reponseA, reponseB] = await Promise.all([
      api.get(`/statistiques/${type}/${codeA.value}`, {
        params: { annee: 2023 },
      }),
      api.get(`/statistiques/${type}/${codeB.value}`, {
        params: { annee: 2023 },
      }),
    ]);

    statistiquesA.value = reponseA.data.statistiques;
    statistiquesB.value = reponseB.data.statistiques;

    comparaisonEffectuee.value = true;

    await afficherGraphique();
  } catch (error) {
    console.error("Erreur comparateur :", error);

    erreur.value =
      error.response?.data?.message ||
      `Impossible de charger les statistiques des ${libelle}.`;
  } finally {
    chargement.value = false;
  }
};

onMounted(async () => {
  try {
    const response = await api.get("/entites-administratives", {
      params: { type: "region", territoire: "METROPOLE", limit: 100 },
    });
    regions.value = response.data.data ?? [];
  } catch (error) {
    console.error("Erreur chargement régions :", error);
    erreur.value = "Impossible de charger les régions.";
  }
});

onBeforeUnmount(() => {
  supprimerGraphique();
});
</script>

<template>
  <section class="comparator">
    <div class="comparator-heading">
      <div>
        <span class="eyebrow">ANALYSE TERRITORIALE</span>
        <h2>Comparateur territorial</h2>
        <p>Compare les principaux indicateurs de deux territoires.</p>
      </div>

      <span class="comparator-icon">⇄</span>
    </div>

    <div class="territory-mode">
      <label for="niveau-territorial">Niveau de comparaison</label>
      <select
        id="niveau-territorial"
        v-model="niveauTerritorial"
        @change="reinitialiserComparaison"
      >
        <option value="departement">Comparer deux départements</option>
        <option value="region">Comparer deux régions</option>
      </select>
    </div>

    <div class="selection-grid">
      <div class="selection-card">
        <label for="territoire-a">Premier territoire</label>
        <select id="territoire-a" v-model="codeA">
          <option value="" disabled>Choisir un territoire</option>
          <option
            v-for="territoire in territoiresDisponibles()"
            :key="territoire._id || territoire.code"
            :value="territoire.code"
          >
            {{ territoire.code }} — {{ territoire.nom || territoire.libelle }}
          </option>
        </select>
      </div>

      <div class="versus">VS</div>

      <div class="selection-card">
        <label for="territoire-b">Second territoire</label>
        <select id="territoire-b" v-model="codeB">
          <option value="" disabled>Choisir un territoire</option>
          <option
            v-for="territoire in territoiresDisponibles()"
            :key="territoire._id || territoire.code"
            :value="territoire.code"
          >
            {{ territoire.code }} — {{ territoire.nom || territoire.libelle }}
          </option>
        </select>
      </div>
    </div>

    <button
      class="compare-button"
      type="button"
      :disabled="chargement || !territoiresDisponibles().length"
      @click="comparer"
    >
      {{ chargement ? "Comparaison en cours..." : "Comparer les territoires" }}
      <span>→</span>
    </button>

    <p v-if="erreur" class="comparator-error">
      {{ erreur }}
    </p>

    <div v-if="comparaisonEffectuee" class="comparison-results">
      <div class="results-heading">
        <div>
          <span class="eyebrow">RÉSULTATS</span>
          <h3>
            {{ nomTerritoire(codeA) }} /
            {{ nomTerritoire(codeB) }}
          </h3>
        </div>

        <span class="year-badge">Données 2023</span>
      </div>

      <div class="comparison-table">
        <div class="comparison-row comparison-header">
          <span>Indicateur</span>
          <span>{{ nomTerritoire(codeA) }}</span>
          <span>{{ nomTerritoire(codeB) }}</span>
          <span>Écart (A - B)</span>
        </div>

        <div
          v-for="indicateur in indicateurs"
          :key="indicateur.cle"
          class="comparison-row"
        >
          <strong>{{ indicateur.label }}</strong>

          <span>
            {{ indicateur.format(lireValeur(statistiquesA, indicateur.cle)) }}
          </span>

          <span>
            {{ indicateur.format(lireValeur(statistiquesB, indicateur.cle)) }}
          </span>

          <span class="difference">
            {{
              formaterEcart(
                lireValeur(statistiquesA, indicateur.cle),
                lireValeur(statistiquesB, indicateur.cle),
                indicateur.pourcentage
              )
            }}
          </span>
        </div>
      </div>

      <div class="chart-card">
        <div class="chart-heading">
          <div>
            <span class="eyebrow">VISUALISATION</span>
            <h3>Comparaison des volumes</h3>
          </div>
        </div>

        <div class="chart-container">
          <canvas ref="canvas"></canvas>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.comparator {
  padding: 28px;
  margin-bottom: 24px;
  color: #e8e2d6;
  background: #17231d;
  border: 1px solid rgba(224, 192, 132, 0.16);
  border-radius: 16px;
}

.comparator-heading,
.results-heading,
.chart-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.eyebrow {
  color: #e0c084;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.8px;
}

.comparator h2 {
  margin: 8px 0;
  font-size: 25px;
}

.comparator-heading p {
  margin: 0;
  color: #a9b0a8;
  font-size: 13px;
}

.comparator-icon {
  color: #e0c084;
  font-size: 36px;
}

.selection-grid {
  display: grid;
  grid-template-columns: 1fr 50px 1fr;
  align-items: end;
  gap: 18px;
  margin-top: 30px;
}

.selection-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.selection-card label {
  color: #b9b2a5;
  font-size: 12px;
}

.selection-card select {
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  color: #f0eadf;
  background: #101a14;
  border: 1px solid rgba(224, 192, 132, 0.25);
  border-radius: 8px;
  outline: none;
}

.selection-card select:focus {
  border-color: #e0c084;
}

.selection-card option {
  color: #f0eadf;
  background: #17231d;
}

.versus {
  padding-bottom: 15px;
  color: #e0c084;
  font-size: 12px;
  font-weight: 800;
  text-align: center;
}

.compare-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
  min-height: 48px;
  margin-top: 22px;
  color: #17231d;
  background: #e0c084;
  border: 0;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.2s, transform 0.2s;
}

.compare-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.compare-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.comparator-error {
  margin-top: 16px;
  padding: 12px;
  color: #ffb6a9;
  background: rgba(180, 65, 50, 0.12);
  border-radius: 8px;
  font-size: 13px;
}

.comparison-results {
  margin-top: 36px;
}

.results-heading {
  margin-bottom: 20px;
}

.results-heading h3,
.chart-heading h3 {
  margin: 7px 0 0;
  font-size: 18px;
}

.year-badge {
  padding: 7px 11px;
  color: #e0c084;
  background: rgba(224, 192, 132, 0.1);
  border-radius: 20px;
  font-size: 11px;
}

.comparison-table {
  overflow-x: auto;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
}

.comparison-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  min-width: 650px;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 12px;
}

.comparison-row:last-child {
  border-bottom: 0;
}

.comparison-header {
  color: #b9b2a5;
  background: rgba(255, 255, 255, 0.035);
  font-size: 11px;
  font-weight: 700;
}

.comparison-row strong {
  color: #e8e2d6;
}

.difference {
  color: #e0c084;
  font-weight: 700;
}

.chart-card {
  margin-top: 28px;
  padding: 22px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px;
}

.chart-container {
  position: relative;
  height: 300px;
  margin-top: 20px;
}

@media (max-width: 700px) {
  .comparator {
    padding: 18px;
  }

  .selection-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .versus {
    padding: 0;
  }

  .comparator h2 {
    font-size: 20px;
  }

  .chart-container {
    height: 250px;
  }
}
</style>
