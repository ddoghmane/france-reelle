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
            <h1>Comprendre la France,<br /><span>territoire par territoire.</span></h1>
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

        <section class="metrics-grid">
          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">DÉPARTEMENTS</span>
              <span class="metric-icon">▦</span>
            </div>
            <strong class="metric-value">
              {{ chargement ? "—" : departements.length.toLocaleString("fr-FR") }}
            </strong>
            <span class="metric-caption">Entités administratives recensées</span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">TERRITOIRES</span>
              <span class="metric-icon">⌖</span>
            </div>
            <strong class="metric-value">France</strong>
            <span class="metric-caption">Métropole et outre-mer</span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">RÉFÉRENTIEL</span>
              <span class="metric-icon">◇</span>
            </div>
            <strong class="metric-value">2026</strong>
            <span class="metric-caption">Code officiel géographique</span>
          </article>

          <article class="metric-card">
            <div class="metric-top">
              <span class="metric-label">DONNÉES STATISTIQUES</span>
              <span class="metric-icon">▤</span>
            </div>
            <strong class="metric-value">2023</strong>
            <span class="metric-caption">Recensement de la population</span>
          </article>
        </section>

        <section class="workspace">
          <div class="map-panel panel">
            <div class="panel-heading">
              <div>
                <p class="eyebrow">CARTOGRAPHIE INTERACTIVE</p>
                <h2>Explorer le territoire</h2>
                <p class="panel-description">
                  Une première vue géographique de la France.
                </p>
              </div>
              <span class="map-tag"><span></span> OPENSTREETMAP</span>
            </div>

            <div class="map-wrapper">
              <MapFrance
                :selected-code="selection?.code ?? null"
                @select="selectionnerDepartement"
              />
              <div class="map-overlay">
                <span class="map-overlay-label">VUE NATIONALE</span>
                <strong>France</strong>
                <small>46°30′ N · 2°12′ E</small>
              </div>
            </div>

            <div class="map-footer">
              <span>© OpenStreetMap contributors</span>
              <span>Contours administratifs : départements métropolitains</span>
            </div>
          </div>

          <aside class="explorer-panel panel">
            <div class="panel-heading explorer-heading">
              <div>
                <p class="eyebrow">BASE ADMINISTRATIVE</p>
                <h2>Départements</h2>
              </div>
              <span class="count-badge">{{ departements.length }}</span>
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
              <button @click="chargerDepartements">Réessayer</button>
            </div>

            <div v-else class="department-list">
              <button
                v-for="departement in departementsFiltres"
                :key="departement._id"
                class="department-item"
                :class="{ selected: selection?._id === departement._id }"
                @click="selection = departement"
              >
                <span class="department-code">{{ departement.code }}</span>
                <span class="department-name">{{ departement.nom }}</span>
                <span class="department-arrow">↗</span>
              </button>

              <p v-if="departementsFiltres.length === 0" class="empty-message">
                Aucun département ne correspond à cette recherche.
              </p>
            </div>

            <div v-if="selection" class="selection-card">
              <div class="selection-top">
                <span class="eyebrow">TERRITOIRE SÉLECTIONNÉ</span>
                <button aria-label="Fermer la sélection" @click="selection = null">×</button>
              </div>
              <strong>{{ selection.nom }}</strong>
              <span>Code département : {{ selection.code }}</span>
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

        <footer class="page-footer">
          <span>FRANCE RÉELLE</span>
          <span>Explorer · Comprendre · Comparer</span>
          <span>Sources : INSEE · COG</span>
        </footer>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import MapFrance from "./components/MapFrance.vue";
import api from "./services/api";

const navigation = [
  { label: "Vue générale", icon: "⌂" },
  { label: "Carte interactive", icon: "◎" },
  { label: "Communes", icon: "▦" },
  { label: "Départements", icon: "▤" },
  { label: "Régions", icon: "◇" },
  { label: "Statistiques", icon: "▥" },
  { label: "Historique COG", icon: "◷" },
];

const sectionActive = ref("Vue générale");
const departements = ref([]);
const chargement = ref(true);
const erreur = ref("");
const recherche = ref("");
const selection = ref(null);

function selectionnerDepartement(code) {
  const codeNormalise = String(code);
  const departement = departements.value.find(
    (item) => String(item.code).padStart(2, "0") === codeNormalise
      || String(item.code) === codeNormalise
  );

  if (departement) {
    selection.value = departement;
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
      params: { type: "departement" },
    });

    departements.value = response.data.data ?? [];
  } catch (error) {
    console.error("Erreur lors du chargement des départements :", error);
    erreur.value =
      error.response?.data?.message ||
      "Impossible de joindre le serveur. Vérifiez que l'API est démarrée.";
  } finally {
    chargement.value = false;
  }
}

onMounted(chargerDepartements);
</script>
