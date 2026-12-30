
<template>
  <section class="demography-page">
    <div class="page-heading">
      <div>
        <p class="eyebrow">OBSERVATOIRE DÉMOGRAPHIQUE · INSEE</p>
        <h2>Démographie et diversité</h2>
        <p class="description">
          Comprendre la composition démographique des territoires français.
        </p>
      </div>
      <span class="source-tag">RECENSEMENT 2023</span>
    </div>

    <div class="territory-selector">
      <label>
        Territoire
        <select v-model="type" @change="changerTerritoire">
          <option value="france">France entière</option>
          <option value="region">Région</option>
          <option value="departement">Département</option>
          <option value="commune">Commune</option>
        </select>
      </label>

      <label v-if="type !== 'france'">
        Code géographique
        <input
          v-model.trim="code"
          :placeholder="placeholderCode"
          @keyup.enter="charger"
        />
      </label>

      <button
        class="load-button"
        @click="charger"
        :disabled="chargement"
      >
        {{ chargement ? "Chargement…" : "Afficher les données" }}
      </button>
    </div>

    <p class="helper">
      Exemples : région Grand Est = 44 · Bas-Rhin = 67 · commune = 01001.
    </p>

    <div v-if="chargement" class="state-message">
      Chargement des données démographiques…
    </div>

    <div v-else-if="erreur" class="error-message">
      {{ erreur }}
    </div>

    <template v-else-if="donnees">
      <div class="territory-summary">
        <div>
          <span class="summary-label">TERRITOIRE</span>
          <strong>{{ nomTerritoire }}</strong>
        </div>

        <div>
          <span class="summary-label">ANNÉE</span>
          <strong>{{ donnees.territoire.annee }}</strong>
        </div>

        <div>
          <span class="summary-label">POPULATION TOTALE</span>
          <strong>{{ formater(donnees.populationTotale) }}</strong>
        </div>
      </div>

      <div class="demography-grid">
        <article class="demography-card">
          <div class="card-heading">
            <div>
              <span class="card-kicker">ORIGINE MIGRATOIRE</span>
              <h3>Immigration</h3>
            </div>
            <span class="card-icon">◎</span>
          </div>

          <div class="main-stat">
            <strong>
              {{ formaterPourcentage(donnees.immigration.pourcentageImmigres) }}
            </strong>
            <span>de la population est immigrée</span>
          </div>

          <div class="bar-group">
            <div class="bar-label">
              <span>Immigrés</span>
              <strong>{{ formater(donnees.immigration.immigres) }}</strong>
            </div>

            <div class="bar-track">
              <div
                class="bar-fill gold"
                :style="{
                  width: largeur(donnees.immigration.pourcentageImmigres)
                }"
              ></div>
            </div>
          </div>

          <div class="bar-group">
            <div class="bar-label">
              <span>Non-immigrés</span>
              <strong>{{ formater(donnees.immigration.nonImmigres) }}</strong>
            </div>

            <div class="bar-track">
              <div
                class="bar-fill muted"
                :style="{
                  width: largeur(100 - donnees.immigration.pourcentageImmigres)
                }"
              ></div>
            </div>
          </div>

          <div class="card-total">
            Total : {{ formater(donnees.immigration.total) }} habitants
          </div>
        </article>

        <article class="demography-card">
          <div class="card-heading">
            <div>
              <span class="card-kicker">NATIONALITÉ</span>
              <h3>Répartition par nationalité</h3>
            </div>
            <span class="card-icon">◇</span>
          </div>

          <div class="main-stat">
            <strong>
              {{ formaterPourcentage(donnees.nationalite.pourcentageEtrangers) }}
            </strong>
            <span>de la population est étrangère</span>
          </div>

          <div class="bar-group">
            <div class="bar-label">
              <span>Étrangers</span>
              <strong>{{ formater(donnees.nationalite.etrangers) }}</strong>
            </div>

            <div class="bar-track">
              <div
                class="bar-fill gold"
                :style="{
                  width: largeur(donnees.nationalite.pourcentageEtrangers)
                }"
              ></div>
            </div>
          </div>

          <div class="bar-group">
            <div class="bar-label">
              <span>Français</span>
              <strong>{{ formater(donnees.nationalite.francais) }}</strong>
            </div>

            <div class="bar-track">
              <div
                class="bar-fill green"
                :style="{
                  width: largeur(100 - donnees.nationalite.pourcentageEtrangers)
                }"
              ></div>
            </div>
          </div>

          <div class="card-total">
            Total : {{ formater(donnees.nationalite.total) }} habitants
          </div>
        </article>
      </div>

      <section class="interpretation-card">
        <h3>Comprendre ces indicateurs</h3>

        <div class="definition-grid">
          <div>
            <strong>Immigré</strong>
            <p>
              Personne née étrangère à l'étranger, qu'elle ait conservé
              une nationalité étrangère ou acquis la nationalité française.
            </p>
          </div>

          <div>
            <strong>Étranger</strong>
            <p>
              Personne qui ne possède pas la nationalité française.
              Elle peut être née en France ou à l'étranger.
            </p>
          </div>
        </div>

        <p class="methodology">
          Les catégories « immigrés / non-immigrés » et « Français / étrangers »
          sont deux classifications distinctes. Elles ne doivent pas être
          confondues ni additionnées entre elles. Les valeurs peuvent être
          décimales car elles proviennent d'estimations statistiques.
        </p>
      </section>

      <div class="source-footer">
        <strong>Sources officielles</strong>
        <span>{{ donnees.sources.immigration }}</span>
        <span>{{ donnees.sources.nationalite }}</span>

        <a
          href="https://www.insee.fr/fr/statistiques/9005331"
          target="_blank"
          rel="noopener noreferrer"
        >
          Données immigration INSEE ↗
        </a>

        <a
          href="https://www.insee.fr/fr/statistiques/9005345"
          target="_blank"
          rel="noopener noreferrer"
        >
          Données nationalité INSEE ↗
        </a>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from "vue";
import api from "../services/api";

const type = ref("france");
const code = ref("F");

const donnees = ref(null);
const chargement = ref(false);
const erreur = ref("");

let requeteId = 0;

const placeholderCode = computed(() => ({
  region: "Ex. 44",
  departement: "Ex. 67",
  commune: "Ex. 01001"
}[type.value] || ""));

const nomTerritoire = computed(() => {
  const territoire = donnees.value?.territoire;

  if (!territoire) {
    return "";
  }

  return territoire.nom ||
    `${territoire.typeGeographique} · ${territoire.code}`;
});

function formater(valeur) {
  if (
    valeur === null ||
    valeur === undefined ||
    !Number.isFinite(Number(valeur))
  ) {
    return "—";
  }

  return Math.round(Number(valeur)).toLocaleString("fr-FR");
}

function formaterPourcentage(valeur) {
  if (
    valeur === null ||
    valeur === undefined ||
    !Number.isFinite(Number(valeur))
  ) {
    return "—";
  }

  return `${Number(valeur).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} %`;
}

function largeur(valeur) {
  const nombre = Number(valeur);

  if (!Number.isFinite(nombre)) {
    return "0%";
  }

  return `${Math.max(0, Math.min(100, nombre))}%`;
}

function changerTerritoire() {
  const codes = {
    france: "F",
    region: "44",
    departement: "67",
    commune: "01001"
  };

  code.value = codes[type.value];

  charger();
}

/**
 * Récupère le véritable nom du territoire
 * dans les collections administratives MongoDB.
 */
async function rechercherNomTerritoire(codeRecherche) {
  if (type.value === "france") {
    return "France entière";
  }

  try {
    let response;

    if (type.value === "commune") {
      response = await api.get(
        `/communes/${encodeURIComponent(codeRecherche)}`
      );
    } else {
      response = await api.get(
        `/entites-administratives/${encodeURIComponent(codeRecherche)}`,
        {
          params: {
            type: type.value
          }
        }
      );
    }

    return response.data?.nom || null;
  } catch (e) {
    console.warn(
      "Impossible de récupérer le nom du territoire :",
      e.response?.data?.message || e.message
    );

    return null;
  }
}

/**
 * Charge les statistiques démographiques INSEE 2023
 * puis récupère le nom officiel du territoire.
 */
async function charger() {
  const identifiant = ++requeteId;

  const codeRecherche = type.value === "france"
    ? "F"
    : code.value.trim();

  if (!codeRecherche) {
    erreur.value = "Veuillez saisir un code géographique.";
    return;
  }

  chargement.value = true;
  erreur.value = "";
  donnees.value = null;

  try {
    const endpoint = type.value === "france"
      ? `/demographie/france/${codeRecherche}`
      : `/demographie/${type.value}/${encodeURIComponent(codeRecherche)}`;

    const response = await api.get(endpoint, {
      params: {
        annee: 2023
      }
    });

    if (identifiant !== requeteId) {
      return;
    }

    const nom = await rechercherNomTerritoire(codeRecherche);

    if (identifiant !== requeteId) {
      return;
    }

    donnees.value = {
      ...response.data,
      territoire: {
        ...response.data.territoire,
        nom
      }
    };
  } catch (e) {
    if (identifiant !== requeteId) {
      return;
    }

    erreur.value =
      e.response?.data?.message ||
      "Impossible de charger les données démographiques.";
  } finally {
    if (identifiant === requeteId) {
      chargement.value = false;
    }
  }
}

charger();
</script>

<style scoped>
.demography-page {
  padding: 8px 0 35px;
  color: #e8eee9;
}

.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 28px;
}

.page-heading h2 {
  margin: 8px 0;
  color: #e0c084;
  font-size: 25px;
}

.eyebrow,
.card-kicker {
  color: #9daaa1;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.3px;
}

.description,
.helper {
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

.territory-selector {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 14px;
  padding: 18px;
  background: #17231c;
  border: 1px solid #29382e;
  border-radius: 12px;
}

.territory-selector label {
  display: grid;
  gap: 8px;
  color: #aeb9b1;
  font-size: 12px;
  min-width: 180px;
}

.territory-selector select,
.territory-selector input {
  min-height: 40px;
  padding: 0 12px;
  color: #edf2ee;
  background: #101a14;
  border: 1px solid #34463a;
  border-radius: 7px;
  outline: none;
}

.territory-selector select:focus,
.territory-selector input:focus {
  border-color: #e0c084;
}

.load-button {
  min-height: 40px;
  padding: 0 18px;
  color: #182017;
  background: #e0c084;
  border: 0;
  border-radius: 7px;
  font-weight: 700;
  cursor: pointer;
}

.load-button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.helper {
  margin: 10px 0 24px;
}

.state-message,
.error-message {
  padding: 18px;
  border-radius: 9px;
  background: #17231c;
  color: #c5cec7;
}

.error-message {
  color: #f0a3a3;
  border: 1px solid #6b3838;
}

.territory-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}

.territory-summary > div {
  display: grid;
  gap: 9px;
  padding: 18px;
  background: #17231c;
  border: 1px solid #29382e;
  border-radius: 10px;
}

.summary-label {
  color: #9daaa1;
  font-size: 10px;
  letter-spacing: 1px;
}

.territory-summary strong {
  color: #e0c084;
  font-size: 19px;
}

.demography-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.demography-card,
.interpretation-card {
  padding: 22px;
  background: #17231c;
  border: 1px solid #29382e;
  border-radius: 12px;
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-heading h3,
.interpretation-card h3 {
  margin: 7px 0 0;
  font-size: 17px;
  color: #e8eee9;
}

.card-icon {
  color: #e0c084;
  font-size: 25px;
}

.main-stat {
  display: grid;
  gap: 5px;
  margin: 28px 0;
}

.main-stat strong {
  color: #e0c084;
  font-size: 36px;
}

.main-stat span {
  color: #a7b0aa;
  font-size: 12px;
}

.bar-group {
  margin-top: 20px;
}

.bar-label {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 9px;
  color: #c6d0c8;
  font-size: 12px;
}

.bar-label strong {
  color: #edf2ee;
  font-variant-numeric: tabular-nums;
}

.bar-track {
  height: 9px;
  overflow: hidden;
  background: #0e1711;
  border-radius: 20px;
}

.bar-fill {
  height: 100%;
  border-radius: 20px;
  transition: width 0.4s ease;
}

.bar-fill.gold {
  background: #e0c084;
}

.bar-fill.muted {
  background: #718078;
}

.bar-fill.green {
  background: #739c7c;
}

.card-total {
  margin-top: 24px;
  padding-top: 14px;
  border-top: 1px solid #304036;
  color: #9daaa1;
  font-size: 11px;
}

.interpretation-card {
  margin-top: 20px;
}

.definition-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.definition-grid strong {
  color: #e0c084;
  font-size: 14px;
}

.definition-grid p,
.methodology {
  color: #a7b0aa;
  font-size: 12px;
  line-height: 1.7;
}

.methodology {
  padding-top: 15px;
  margin-top: 18px;
  border-top: 1px solid #304036;
}

.source-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-top: 20px;
  padding: 16px;
  color: #a7b0aa;
  background: #131e17;
  border-radius: 9px;
  font-size: 11px;
}

.source-footer strong {
  color: #e0c084;
}

.source-footer a {
  color: #e0c084;
  text-decoration: none;
}

.source-footer a:hover {
  text-decoration: underline;
}

@media (max-width: 760px) {
  .demography-grid,
  .territory-summary,
  .definition-grid {
    grid-template-columns: 1fr;
  }

  .page-heading {
    flex-direction: column;
  }

  .territory-selector {
    align-items: stretch;
  }

  .territory-selector label {
    width: 100%;
  }
}
</style>
