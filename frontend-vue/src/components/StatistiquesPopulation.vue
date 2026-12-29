<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

const props = defineProps({
  population: {
    type: Object,
    default: null,
  },
  chargement: {
    type: Boolean,
    default: false,
  },
});

const canvas = ref(null);
let graphique = null;

const tranchesAge = [
  { label: "Moins de 15 ans", key: "moins15Ans" },
  { label: "15 à 24 ans", key: "de15a24Ans" },
  { label: "25 à 39 ans", key: "de25a39Ans" },
  { label: "40 à 54 ans", key: "de40a54Ans" },
  { label: "55 à 64 ans", key: "de55a64Ans" },
  { label: "65 à 79 ans", key: "de65a79Ans" },
  { label: "80 ans et plus", key: "plus80Ans" },
];

function detruireGraphique() {
  if (graphique) {
    graphique.destroy();
    graphique = null;
  }
}

async function mettreAJourGraphique() {
  await nextTick();

  if (!props.population || !canvas.value) {
    detruireGraphique();
    return;
  }

  const valeurs = tranchesAge.map((tranche) =>
    Number(props.population[tranche.key] ?? 0)
  );

  if (graphique) {
    graphique.data.datasets[0].data = valeurs;
    graphique.update();
    return;
  }

  graphique = new Chart(canvas.value, {
    type: "bar",
    data: {
      labels: tranchesAge.map((tranche) => tranche.label),
      datasets: [
        {
          label: "Population",
          data: valeurs,
          backgroundColor: "rgba(224, 192, 132, 0.78)",
          borderColor: "#E0C084",
          borderWidth: 1,
          borderRadius: 5,
          barThickness: 18,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${Math.round(context.raw).toLocaleString("fr-FR")} habitants`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: {
            color: "rgba(255,255,255,0.07)",
          },
          ticks: {
            color: "#929c93",
            callback(value) {
              return Number(value).toLocaleString("fr-FR");
            },
          },
        },
        y: {
          grid: {
            display: false,
          },
          ticks: {
            color: "#c5ccc5",
          },
        },
      },
    },
  });
}

watch(
  () => props.population,
  mettreAJourGraphique,
  { deep: true }
);

onMounted(mettreAJourGraphique);

onBeforeUnmount(detruireGraphique);
</script>

<template>
  <section class="population-chart-panel panel">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">STRUCTURE DÉMOGRAPHIQUE</p>
        <h2>Population par tranche d'âge</h2>
        <p class="panel-description">
          Répartition des habitants selon leur âge · INSEE 2023
        </p>
      </div>
      <span class="metric-icon">▥</span>
    </div>

    <div v-if="chargement" class="chart-message">
      Chargement des données démographiques…
    </div>

    <div v-else-if="!population" class="chart-message">
      Aucune donnée démographique disponible.
    </div>

    <div v-else class="population-chart-container">
      <canvas ref="canvas"></canvas>
    </div>
  </section>
</template>

<style scoped>
.population-chart-panel {
  margin-top: 19px;
  padding-bottom: 18px;
}

.population-chart-container {
  position: relative;
  height: 290px;
  padding: 8px 20px 0;
}

.chart-message {
  min-height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}
</style>
