<template>
  <section class="security-page">
    <div class="security-heading">
      <div>
        <p class="eyebrow">OBSERVATOIRE TERRITORIAL</p>
        <h2>Sécurité territoriale</h2>
        <p class="description">
          Les faits enregistrés par la police et la gendarmerie nationales.
        </p>
      </div>
      <span class="source-tag">SSMSI · 2025</span>
    </div>

    <div class="filters">
      <label>
        Département
        <select v-model="departementCode" @change="charger">
          <option v-for="dep in optionsDepartements" :key="dep.code" :value="dep.code">
            {{ dep.code }} · {{ dep.nom }}
          </option>
        </select>
      </label>

      <label>
        Année
        <select v-model="annee" @change="charger">
          <option v-for="year in annees" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </label>
    </div>

    <p v-if="chargement" class="state-message">Chargement des données…</p>
    <p v-else-if="erreur" class="state-message error">{{ erreur }}</p>

    <template v-else-if="donnees">
      <div class="data-summary">
        <div>
          <span class="summary-label">DÉPARTEMENT</span>
          <strong>{{ donnees.departement }}</strong>
        </div>
        <div>
          <span class="summary-label">ANNÉE</span>
          <strong>{{ donnees.annee }}</strong>
        </div>
        <div>
          <span class="summary-label">INDICATEURS</span>
          <strong>{{ donnees.indicateurs.length }}</strong>
        </div>
      </div>

      <div class="indicator-list">
        <article
          v-for="item in donnees.indicateurs"
          :key="item.indicateur"
          class="indicator-card"
        >
          <div class="indicator-info">
            <h3>{{ item.indicateur }}</h3>
            <span>{{ item.unite }} · {{ item.baseTaux }} pour le taux</span>
          </div>
          <div class="indicator-values">
            <strong>{{ formater(item.nombre) }}</strong>
            <span>{{ formaterTaux(item.tauxPourMille) }} ‰</span>
          </div>
        </article>
      </div>

      <p class="methodology">
        Les nombres et taux correspondent aux indicateurs publiés par le SSMSI.
        Les unités varient selon les catégories (victimes, infractions,
        véhicules ou personnes mises en cause). Les taux sont affichés tels
        que publiés ; leur dénominateur peut varier selon l'indicateur.
        Ces données décrivent les faits enregistrés et non l'ensemble des faits
        réellement commis.
      </p>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import api from "../services/api";

const props = defineProps({
  departements: { type: Array, default: () => [] }
});

const annees = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];
const annee = ref(2025);
const departementCode = ref("29");
const donnees = ref(null);
const chargement = ref(false);
const erreur = ref("");

const optionsDepartements = computed(() => {
  const liste = props.departements.map(dep => ({
    code: String(dep.code ?? dep.codeDepartement ?? dep.code_departement ?? ""),
    nom: dep.nom ?? dep.libelle ?? dep.name ?? ""
  })).filter(dep => dep.code);

  if (!liste.some(dep => dep.code === "29")) {
    liste.push({ code: "29", nom: "Finistère" });
  }

  return liste.sort((a, b) => a.code.localeCompare(b.code, "fr"));
});

function formater(valeur) {
  if (valeur === null || valeur === undefined) return "—";
  return Number(valeur).toLocaleString("fr-FR");
}

function formaterTaux(valeur) {
  if (valeur === null || valeur === undefined) return "—";
  return Number(valeur).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

async function charger() {
  chargement.value = true;
  erreur.value = "";
  donnees.value = null;

  try {
    const response = await api.get(
      `/securite/departement/${departementCode.value}`,
      { params: { annee: annee.value } }
    );
    donnees.value = response.data;
  } catch (e) {
    erreur.value = e.response?.data?.message || "Impossible de charger les données.";
  } finally {
    chargement.value = false;
  }
}

onMounted(charger);
</script>

<style scoped>
.security-page {
  padding: 8px 0 30px;
}
.security-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 28px;
}
.security-heading h2 {
  margin: 8px 0;
  color: #e0c084;
  font-size: 25px;
}
.description {
  color: #a7b0aa;
  font-size: 13px;
}
.source-tag {
  color: #e0c084;
  border: 1px solid #66583b;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 11px;
  white-space: nowrap;
}
.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}
.filters label {
  display: grid;
  gap: 8px;
  color: #a7b0aa;
  font-size: 12px;
}
.filters select {
  min-width: 190px;
  padding: 11px 14px;
  color: #f0eee7;
  background: #18251e;
  border: 1px solid #35443a;
  border-radius: 8px;
}
.data-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}
.data-summary > div,
.indicator-card {
  background: #18251e;
  border: 1px solid #2c3b31;
  border-radius: 10px;
  padding: 17px;
}
.summary-label,
.indicator-info span {
  display: block;
  color: #9aa79d;
  font-size: 10px;
  letter-spacing: .07em;
  margin-bottom: 8px;
}
.data-summary strong {
  color: #e0c084;
  font-size: 22px;
}
.indicator-list {
  display: grid;
  gap: 10px;
}
.indicator-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}
.indicator-info h3 {
  margin: 0 0 7px;
  color: #f0eee7;
  font-size: 13px;
}
.indicator-info span {
  margin: 0;
  letter-spacing: 0;
}
.indicator-values {
  text-align: right;
  white-space: nowrap;
}
.indicator-values strong {
  display: block;
  color: #e0c084;
  font-size: 17px;
}
.indicator-values span {
  display: block;
  margin-top: 5px;
  color: #a7b0aa;
  font-size: 11px;
}
.methodology {
  margin-top: 20px;
  color: #929e95;
  font-size: 11px;
  line-height: 1.7;
}
.state-message {
  color: #e0c084;
  padding: 20px 0;
}
.error {
  color: #e99b91;
}
@media (max-width: 650px) {
  .data-summary {
    grid-template-columns: 1fr;
  }
  .indicator-card {
    align-items: flex-start;
  }
  .indicator-values strong {
    font-size: 14px;
  }
}
</style>
