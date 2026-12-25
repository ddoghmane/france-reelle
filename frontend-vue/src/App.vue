
<template>
  <main>
    <header class="header">
      <div class="header-content">
        <p class="eyebrow">GÉOGRAPHIE • TERRITOIRES • DONNÉES INSEE</p>
        <h1>France Réelle</h1>
        <p class="subtitle">
          Explorez les territoires et les divisions administratives françaises.
        </p>
      </div>
    </header>

    <section class="map-section">
      <div class="section-heading">
        <h2>Carte de France</h2>
        <p>Explorez le territoire français.</p>
      </div>

      <MapFrance />
    </section>

    <section class="departements">
      <div class="section-heading">
        <h2>Départements</h2>
        <p>
          Retrouvez les départements enregistrés dans la base de données.
        </p>
      </div>

      <div v-if="chargement" class="status-message">
        Chargement des départements...
      </div>

      <div v-else-if="erreur" class="status-message error">
        {{ erreur }}
      </div>

      <template v-else>
        <div class="results-info">
          {{ departements.length }} département(s) trouvé(s)
        </div>

        <div
          v-for="departement in departements"
          :key="departement._id"
          class="card"
        >
          <h3>{{ departement.nom }}</h3>

          <p class="department-code">
            Code : {{ departement.code }}
          </p>

          <p class="department-territory" v-if="departement.territoire">
            {{ departement.territoire.nom }}
          </p>

          <p class="population">
            Population :
            <strong>
              {{
                departement.population != null
                  ? Number(departement.population).toLocaleString("fr-FR")
                  : "Non renseignée"
              }}
            </strong>
          </p>
        </div>

        <p v-if="departements.length === 0" class="empty-state">
          Aucun département trouvé dans la base de données.
        </p>
      </template>
    </section>
  </main>
</template>

<script setup>
import { ref, onMounted } from "vue";
import MapFrance from "./components/MapFrance.vue";
import api from "./services/api";

const departements = ref([]);
const chargement = ref(true);
const erreur = ref("");

async function chargerDepartements() {
  chargement.value = true;
  erreur.value = "";

  try {
    const response = await api.get("/entites-administratives", {
      params: {
        type: "departement"
      }
    });

    departements.value = response.data.data;
  } catch (error) {
    console.error("Erreur lors du chargement des départements :", error);

    erreur.value =
      error.response?.data?.message ||
      "Impossible de charger les départements. Vérifiez le serveur API.";
  } finally {
    chargement.value = false;
  }
}

onMounted(() => {
  chargerDepartements();
});
</script>
