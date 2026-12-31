vue
<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#" @click.prevent="sectionActive = 'Vue générale'">
        <span class="brand-mark">FR</span>
        <span class="brand-text">
          <strong>FRANCE RÉELLE</strong>
          <small>OBSERVATOIRE TERRITORIAL</small>
        </span>
      </a>

      <div class="sidebar-label">EXPLORATION</div>

      <nav class="navigation">
        <button
          v-for="item in navigation"
          :key="item.label"
          class="nav-item"
          :class="{ active: sectionActive === item.label }"
          @click="sectionActive = item.label"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          {{ item.label }}
        </button>
      </nav>

      <div class="sidebar-bottom">
        <div class="data-status">
          <span class="status-dot"></span>
          <span>
            <strong>Base territoriale</strong>
            <small>COG 2026</small>
          </span>
        </div>

        <p class="sidebar-version">FRANCE RÉELLE · VERSION 1.0</p>
      </div>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div class="breadcrumb">
          <span>France</span>
          <span class="breadcrumb-separator">/</span>
          <strong>{{ sectionActive }}</strong>
        </div>

        <div class="topbar-right">
          <span class="topbar-date">DONNÉES TERRITORIALES</span>
          <span class="topbar-indicator"></span>
        </div>
      </header>

      <div class="page-content">
        <section class="welcome-section">
          <div>
            <p class="eyebrow">GÉOGRAPHIE · DÉMOGRAPHIE · ÉCONOMIE</p>

            <h1>
              Comprendre la France,<br />
              <span>territoire par territoire.</span>
            </h1>

            <p class="welcome-description">
              Explorez les territoires français à travers leurs données
              administratives, démographiques et socio-économiques.
            </p>
          </div>

          <div class="edition">
            <span class="edition-label">RÉFÉRENTIEL</span>
            <strong>COG 2026</strong>
            <span>INSEE · France</span>
          </div>
        </section>

        <Communes v-if="sectionActive === 'Communes'" />
<Regions v-else-if="sectionActive === 'Régions'" />
<Statistiques v-else-if="sectionActive === 'Statistiques'" />


        <ComparateurTerritorial
          v-else-if="sectionActive === 'Comparateur'"
          :departements="departements"
        />

        <SecuriteTerritoriale
          v-else-if="sectionActive === 'Sécurité'"
          :departements="departements"
        />

        <DemographieDiversite
          v-else-if="sectionActive === 'Démographie'"
        />

        <template v-else>
        <section class="metrics-grid">
          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">POPULATION TOTALE</span>
              <span class="metric-icon">◎</span>
            </div>

            <strong class="metric-value">
              {{ chargementStatistiques
                ? "…"
                : formaterNombre(statistiques?.population?.totale) }}
            </strong>

            <span class="metric-caption">
              {{ libelleTerritoireStatistiques }}
            </span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">POPULATION ACTIVE</span>
              <span class="metric-icon">↗</span>
            </div>

            <strong class="metric-value">
              {{ chargementStatistiques
                ? "…"
                : formaterNombre(statistiques?.emploi?.populationActive15a64) }}
            </strong>

            <span class="metric-caption">
              Actifs de 15 à 64 ans
            </span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">TAUX DE CHÔMAGE</span>
              <span class="metric-icon">◇</span>
            </div>

            <strong class="metric-value">
              {{ chargementStatistiques
                ? "…"
                : formaterPourcentage(statistiques?.emploi?.tauxChomage15a64Pct) }}
            </strong>

            <span class="metric-caption">
              Chômage des 15–64 ans
            </span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">ÉLÈVES ET ÉTUDIANTS</span>
              <span class="metric-icon">▤</span>
            </div>

            <strong class="metric-value">
              {{ chargementStatistiques
                ? "…"
                : formaterNombre(statistiques?.emploi?.elevesEtudiantsStagiaires15Plus) }}
            </strong>

            <span class="metric-caption">
              Élèves, étudiants et stagiaires
            </span>
          </article>
        </section>

        <p v-if="erreurStatistiques" class="metric-caption">
          {{ erreurStatistiques }}
        </p>

        <section class="workspace">
          <div class="map-panel panel">
            <div class="panel-heading">
              <div>
                <p class="eyebrow">CARTOGRAPHIE INTERACTIVE</p>

                <h2>Explorer le territoire</h2>

                <p class="panel-description">
                  <template v-if="selection">
                    Communes du département {{ selection.nom }}.
                  </template>

                  <template v-else>
                    Sélectionnez un département pour explorer ses communes.
                  </template>
                </p>
              </div>

              <span class="map-tag">
                <span></span>
                OPENSTREETMAP
              </span>
            </div>

            <div class="map-wrapper">
              <MapFrance
                :selected-code="selection?.code ?? null"
                :selected-commune-code="communeSelectionnee?.code ?? null"
                @select="selectionnerDepartement"
                @select-commune="selectionnerCommune"
              />

              <div class="map-overlay">
                <span class="map-overlay-label">
                  {{ selection ? "VUE DÉPARTEMENTALE" : "VUE NATIONALE" }}
                </span>

                <strong>
                  {{ selection ? selection.nom : "France" }}
                </strong>

                <small>
                  {{ selection
                    ? `Département ${selection.code}`
                    : "46°30′ N · 2°12′ E" }}
                </small>
              </div>
            </div>

            <div class="map-footer">
              <span>© OpenStreetMap contributors</span>

              <span>
                Contours administratifs :
                {{ selection ? "communes" : "départements métropolitains" }}
              </span>
            </div>
          </div>

          <aside class="explorer-panel panel">
            <div class="panel-heading explorer-heading">
              <div>
                <p class="eyebrow">BASE ADMINISTRATIVE</p>
                <h2>Départements</h2>
              </div>

              <span class="count-badge">
                {{ departements.length }}
              </span>
            </div>

            <label class="search-box">
              <span>⌕</span>

              <input
                v-model="recherche"
                type="search"
                placeholder="Rechercher un département..."
              />

              <kbd>⌘ K</kbd>
            </label>

            <div v-if="chargement" class="state-message">
              <span class="loader"></span>
              Chargement des départements...
            </div>

            <div v-else-if="erreur" class="state-message error-message">
              {{ erreur }}

              <button @click="chargerDepartements">
                Réessayer
              </button>
            </div>

            <div v-else class="department-list">
              <button
                v-for="departement in departementsFiltres"
                :key="departement._id"
                class="department-item"
                :class="{
                  selected: selection?._id === departement._id
                }"
                @click="selectionnerDepartement(departement.code)"
              >
                <span class="department-code">
                  {{ departement.code }}
                </span>

                <span class="department-name">
                  {{ departement.nom }}
                </span>

                <span class="department-arrow">↗</span>
              </button>

              <p
                v-if="departementsFiltres.length === 0"
                class="empty-message"
              >
                Aucun département ne correspond à cette recherche.
              </p>
            </div>

            <div v-if="selection" class="selection-card">
              <div class="selection-top">
                <span class="eyebrow">TERRITOIRE SÉLECTIONNÉ</span>

                <button
                  aria-label="Fermer la sélection"
                  @click="effacerSelection"
                >
                  ×
                </button>
              </div>

              <strong>{{ selection.nom }}</strong>

              <span>
                Code département : {{ selection.code }}
              </span>

              <span v-if="selection.parent">
                Région : {{ selection.parent.nom }}
              </span>

              <span v-if="selection.territoire">
                Territoire : {{ selection.territoire.nom }}
              </span>

              <span>
                Population :
                {{
                  selection.population != null
                    ? Number(selection.population).toLocaleString("fr-FR")
                    : "Donnée non renseignée"
                }}
              </span>
            </div>

            <div class="explorer-footer">
              <span class="status-dot"></span>

              {{ departements.length }} entités chargées depuis l'API
            </div>
          </aside>
        </section>

        <!-- GRAPHIQUE DE LA STRUCTURE DEMOGRAPHIQUE -->
        <StatistiquesPopulation
          :population="statistiques?.population ?? null"
          :chargement="chargementStatistiques"
        />

        <!-- FICHE COMMUNALE -->
        <section
          v-if="communeSelectionnee"
          class="commune-detail-panel panel"
        >
          <div class="panel-heading">
            <div>
              <p class="eyebrow">FICHE COMMUNALE · COG 2026</p>

              <h2>
                {{ ficheCommune?.nom || communeSelectionnee.nom }}
              </h2>

              <p class="panel-description">
                Découvrez le territoire, son histoire et ses caractéristiques.
              </p>
            </div>

            <button
              class="close-commune-button"
              aria-label="Fermer la fiche"
              @click="effacerCommune"
            >
              ×
            </button>
          </div>

          <div v-if="chargementCommune" class="state-message">
            <span class="loader"></span>
            Chargement de la fiche communale...
          </div>

          <template v-else>
            <!-- PHOTO ET DESCRIPTION -->
            <div class="commune-presentation">
              <div class="commune-photo">
                <img
                  v-if="presentationCommune?.photo"
                  :src="presentationCommune.photo"
                  :alt="`Photo de ${ficheCommune?.nom || communeSelectionnee.nom}`"
                  loading="lazy"
                />

                <div v-else class="commune-photo-placeholder">
                  <span>FR</span>
                  <small>
                    {{ ficheCommune?.nom || communeSelectionnee.nom }}
                  </small>
                  <span class="placeholder-caption">
                    Photographie non disponible
                  </span>
                </div>

                <span class="photo-credit" v-if="presentationCommune?.titre">
                  Wikimedia
                </span>
              </div>

              <div class="commune-description">
                <p class="eyebrow">DÉCOUVERTE DU TERRITOIRE</p>

                <h3>
                  {{ presentationCommune?.titre || ficheCommune?.nom || communeSelectionnee.nom }}
                </h3>

                <p
                  v-if="presentationCommune?.descriptionCourte"
                  class="commune-subtitle"
                >
                  {{ presentationCommune.descriptionCourte }}
                </p>

                <p class="commune-extract">
                  {{
                    presentationCommune?.description ||
                    `Découvrez ${ficheCommune?.nom || communeSelectionnee.nom}, son territoire et ses caractéristiques administratives. La description historique et géographique n'est pas encore disponible.`
                  }}
                </p>

                <a
                  v-if="presentationCommune?.url"
                  class="wikipedia-link"
                  :href="presentationCommune.url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  En savoir plus sur Wikipédia ↗
                </a>

                <span
                  v-if="chargementPresentation"
                  class="presentation-loading"
                >
                  Recherche de la présentation...
                </span>
              </div>
            </div>

            <!-- INFORMATIONS ADMINISTRATIVES -->
            <div class="detail-section-heading">
              <p class="eyebrow">IDENTITÉ ADMINISTRATIVE</p>
              <h3>Informations territoriales</h3>
            </div>

            <div class="commune-detail-grid">
              <article class="commune-detail-item">
                <span>CODE COG</span>
                <strong>{{ ficheCommune?.code || communeSelectionnee.code }}</strong>
              </article>

              <article class="commune-detail-item">
                <span>TYPE COG</span>
                <strong>{{ ficheCommune?.typeCog || "Non renseigné" }}</strong>
              </article>

              <article class="commune-detail-item">
                <span>DÉPARTEMENT</span>
                <strong>
                  {{
                    ficheCommune?.entiteAdministrative?.nom ||
                    selection?.nom ||
                    "Non renseigné"
                  }}
                </strong>
              </article>

              <article class="commune-detail-item">
                <span>RÉGION</span>
                <strong>
                  {{
                    ficheCommune?.entiteAdministrative?.parent?.nom ||
                    selection?.parent?.nom ||
                    "Non renseignée"
                  }}
                </strong>
              </article>

              <article class="commune-detail-item">
                <span>TERRITOIRE</span>
                <strong>
                  {{
                    ficheCommune?.territoire?.nom ||
                    selection?.territoire?.nom ||
                    "Non renseigné"
                  }}
                </strong>
              </article>

              <article class="commune-detail-item">
                <span>POPULATION</span>
                <strong>
                  {{
                    ficheCommune?.population != null
                      ? Number(ficheCommune.population).toLocaleString("fr-FR")
                      : "Donnée non renseignée"
                  }}
                </strong>
              </article>

              <article class="commune-detail-item">
                <span>SUPERFICIE</span>
                <strong>
                  {{
                    ficheCommune?.superficie != null
                      ? `${ficheCommune.superficie} km²`
                      : "Donnée non renseignée"
                  }}
                </strong>
              </article>

              <article class="commune-detail-item">
                <span>SOURCE</span>
                <strong>
                  {{ ficheCommune?.sourceCog || "COG 2026" }}
                </strong>
              </article>
            </div>
          </template>

          <p v-if="erreurCommune" class="commune-error">
            {{ erreurCommune }}
          </p>
        </section>

        <footer class="page-footer">
          <span>FRANCE RÉELLE</span>
          <span>Explorer · Comprendre · Comparer</span>
          <span>Sources : INSEE · COG · Wikipédia</span>
        </footer>
        </template>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import MapFrance from "./components/MapFrance.vue";
import StatistiquesPopulation from "./components/StatistiquesPopulation.vue";
import Regions from "./components/Regions.vue";
import Statistiques from "./components/Statistiques.vue";

import ComparateurTerritorial from "./components/ComparateurTerritorial.vue";
import SecuriteTerritoriale from "./components/SecuriteTerritoriale.vue";
import DemographieDiversite from "./components/DemographieDiversite.vue";
import Communes from "./components/Communes.vue";
import api from "./services/api";

const navigation = [
  { label: "Vue générale", icon: "⌂" },
  { label: "Carte interactive", icon: "◎" },
  { label: "Communes", icon: "▦" },
  { label: "Départements", icon: "▤" },
  { label: "Régions", icon: "◇" },
  { label: "Statistiques", icon: "▥" },
  { label: "Comparateur", icon: "⇄" },
  { label: "Sécurité", icon: "⚑" },
  { label: "Démographie", icon: "◉" },
  { label: "Historique COG", icon: "◷" },
];

const sectionActive = ref("Vue générale");

const departements = ref([]);
const chargement = ref(true);
const erreur = ref("");

const recherche = ref("");
const selection = ref(null);

const communeSelectionnee = ref(null);
const ficheCommune = ref(null);
const chargementCommune = ref(false);
const erreurCommune = ref("");

const presentationCommune = ref(null);
const chargementPresentation = ref(false);

let requeteCommuneId = 0;

const statistiques = ref(null);
const chargementStatistiques = ref(false);
const erreurStatistiques = ref("");
let requeteStatistiquesId = 0;

const libelleTerritoireStatistiques = computed(() => {
  if (communeSelectionnee.value) {
    return `Commune · ${communeSelectionnee.value.nom}`;
  }

  if (selection.value) {
    return `Département · ${selection.value.nom}`;
  }

  return "France entière";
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
    maximumFractionDigits: 1,
  })} %`;
}

async function chargerStatistiques(type = "global", code = null) {
  const identifiantRequete = ++requeteStatistiquesId;

  chargementStatistiques.value = true;
  erreurStatistiques.value = "";

  let endpoint = "/statistiques";
  let configuration = {
    params: {
      annee: 2023,
      typeCog: "COM",
    },
  };

  if (type === "departement") {
    endpoint = `/statistiques/departement/${encodeURIComponent(code)}`;
    configuration = {};
  } else if (type === "commune") {
    endpoint = `/statistiques/commune/${encodeURIComponent(code)}`;
    configuration = {
      params: {
        typeCog: "COM",
      },
    };
  }

  try {
    const response = await api.get(endpoint, configuration);

    if (identifiantRequete !== requeteStatistiquesId) return;

    statistiques.value =
      response.data.statistiques ?? response.data;
  } catch (error) {
    if (identifiantRequete !== requeteStatistiquesId) return;

    console.error("Erreur lors du chargement des statistiques :", error);

    statistiques.value = null;
    erreurStatistiques.value =
      error.response?.data?.message ||
      "Impossible de charger les statistiques territoriales.";
  } finally {
    if (identifiantRequete === requeteStatistiquesId) {
      chargementStatistiques.value = false;
    }
  }
}

function selectionnerDepartement(code) {
  const codeNormalise = String(code);

  const departement = departements.value.find(
    (item) =>
      String(item.code).padStart(2, "0") === codeNormalise ||
      String(item.code) === codeNormalise
  );

  if (!departement) return;

  selection.value = departement;

  effacerCommune();
  chargerStatistiques("departement", codeNormalise);
}

function effacerSelection() {
  selection.value = null;
  effacerCommune();
  chargerStatistiques("global");
}

function effacerCommune() {
  requeteCommuneId++;

  communeSelectionnee.value = null;
  ficheCommune.value = null;
  chargementCommune.value = false;
  erreurCommune.value = "";

  presentationCommune.value = null;
  chargementPresentation.value = false;
}

/**
 * Récupère une présentation encyclopédique
 * depuis l'API publique de Wikipédia.
 */
async function chargerPresentationCommune(nom, identifiantRequete) {
  presentationCommune.value = null;
  chargementPresentation.value = true;

  try {
    const url =
      `https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(nom)}`;

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Présentation Wikipédia indisponible.");
    }

    const data = await response.json();

    if (identifiantRequete !== requeteCommuneId) return;

    presentationCommune.value = {
      titre: data.title || nom,
      descriptionCourte: data.description || "",
      description: data.extract || "",
      photo:
        data.thumbnail?.source ||
        data.originalimage?.source ||
        null,
      url: data.content_urls?.desktop?.page || null,
    };
  } catch (error) {
    if (identifiantRequete !== requeteCommuneId) return;

    console.warn(
      "Présentation Wikipédia indisponible :",
      error.message
    );

    presentationCommune.value = null;
  } finally {
    if (identifiantRequete === requeteCommuneId) {
      chargementPresentation.value = false;
    }
  }
}

async function selectionnerCommune(feature) {
  if (!feature?.code) return;

  const code = String(feature.code);
  const nom = feature.nom || "Commune sélectionnée";
  const identifiantRequete = ++requeteCommuneId;

  communeSelectionnee.value = {
    code,
    nom,
  };

  chargerStatistiques("commune", code);

  ficheCommune.value = null;
  presentationCommune.value = null;

  erreurCommune.value = "";
  chargementCommune.value = true;

  // Chargement indépendant de la présentation Wikipédia.
  chargerPresentationCommune(nom, identifiantRequete);

  try {
    const response = await api.get(
      `/communes/${encodeURIComponent(code)}`,
      {
        params: {
          typeCog: "COM",
        },
      }
    );

    if (identifiantRequete !== requeteCommuneId) return;

    ficheCommune.value = response.data;
  } catch (error) {
    if (identifiantRequete !== requeteCommuneId) return;

    console.error(
      "Erreur lors du chargement de la commune :",
      error
    );

    erreurCommune.value =
      error.response?.data?.message ||
      "Impossible de récupérer les informations de cette commune.";
  } finally {
    if (identifiantRequete === requeteCommuneId) {
      chargementCommune.value = false;
    }
  }
}

const departementsFiltres = computed(() => {
  const terme = recherche.value.trim().toLocaleLowerCase("fr");

  if (!terme) return departements.value;

  return departements.value.filter((departement) =>
    `${departement.nom} ${departement.code}`
      .toLocaleLowerCase("fr")
      .includes(terme)
  );
});

async function chargerDepartements() {
  chargement.value = true;
  erreur.value = "";

  try {
    const response = await api.get("/entites-administratives", {
      params: {
        type: "departement",
        territoire: "METROPOLE",
        limit: 500,
      },
    });

    departements.value = response.data.data ?? [];
  } catch (error) {
    console.error(
      "Erreur lors du chargement des départements :",
      error
    );

    erreur.value =
      error.response?.data?.message ||
      "Impossible de joindre le serveur. Vérifiez que l'API est démarrée.";
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerDepartements();
  chargerStatistiques("global");
});
</script>

<style scoped>
.commune-detail-panel {
  margin-top: 22px;
  padding: 22px;
}

.close-commune-button {
  width: 34px;
  height: 34px;
  border: 1px solid var(--border, #354238);
  border-radius: 8px;
  background: transparent;
  color: var(--text, #f2ead8);
  font-size: 22px;
  cursor: pointer;
}

.commune-presentation {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 24px;
  margin-top: 22px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border, #354238);
}

.commune-photo {
  position: relative;
  min-height: 260px;
  overflow: hidden;
  border: 1px solid var(--border, #354238);
  border-radius: 12px;
  background: #17231b;
}

.commune-photo img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 260px;
  max-height: 360px;
  object-fit: cover;
}

.commune-photo-placeholder {
  display: flex;
  min-height: 260px;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #e0c084;
  background:
    radial-gradient(circle at center, #344b39 0%, #17231b 70%);
}

.commune-photo-placeholder > span:first-child {
  font-size: 48px;
  font-weight: 800;
  letter-spacing: 5px;
}

.commune-photo-placeholder small {
  font-size: 18px;
  font-weight: 700;
}

.placeholder-caption {
  color: #9aa79b;
  font-size: 11px;
}

.photo-credit {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 5px 9px;
  border-radius: 5px;
  background: rgba(16, 25, 20, 0.85);
  color: #f0e5cf;
  font-size: 10px;
}

.commune-description {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 12px;
  min-width: 0;
}

.commune-description h3 {
  margin: 0;
  color: var(--text, #f2ead8);
  font-size: 25px;
  font-weight: 700;
}

.commune-subtitle {
  margin: 0;
  color: #d7bd88;
  font-size: 13px;
  font-weight: 600;
}

.commune-extract {
  margin: 0;
  color: var(--muted, #a5b0a5);
  font-size: 13px;
  line-height: 1.8;
}

.wikipedia-link {
  display: inline-block;
  margin-top: 5px;
  color: #e0c084;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.wikipedia-link:hover {
  text-decoration: underline;
}

.presentation-loading {
  color: var(--muted, #9aa79b);
  font-size: 11px;
}

.detail-section-heading {
  margin-top: 24px;
}

.detail-section-heading h3 {
  margin: 6px 0 0;
  color: var(--text, #f2ead8);
  font-size: 17px;
}

.commune-detail-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.commune-detail-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 15px;
  border: 1px solid var(--border, #354238);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
}

.commune-detail-item span {
  color: var(--muted, #9aa79b);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.8px;
}

.commune-detail-item strong {
  color: var(--text, #f2ead8);
  font-size: 13px;
  overflow-wrap: anywhere;
}

.commune-error {
  margin-top: 14px;
  color: #e6a18d;
  font-size: 12px;
}

@media (max-width: 900px) {
  .commune-presentation {
    grid-template-columns: 1fr;
  }

  .commune-detail-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .commune-detail-grid {
    grid-template-columns: 1fr;
  }

  .commune-detail-panel {
    padding: 15px;
  }
}
</style>

