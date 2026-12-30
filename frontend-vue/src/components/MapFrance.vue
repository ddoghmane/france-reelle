vue
<template>
  <div class="map-container">
    <div ref="mapElement" id="map"></div>

    <div v-if="chargementCommunes" class="map-status">
      Chargement des contours communaux...
    </div>

    <div v-if="erreur" class="map-error">
      {{ erreur }}
    </div>

    <div v-else-if="erreurCommunes" class="map-error">
      {{ erreurCommunes }}
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

const props = defineProps({
  selectedCode: {
    type: String,
    default: null,
  },

  selectedCommuneCode: {
    type: String,
    default: null,
  },
});

const emit = defineEmits([
  "select",
  "select-commune",
]);

const mapElement = ref(null);

const erreur = ref("");
const erreurCommunes = ref("");
const chargementCommunes = ref(false);

let map = null;
let geoJsonLayer = null;
let communesLayer = null;
let boundsFrance = null;

let requeteCommunesId = 0;

const centreFrance = [46.603354, 1.888334];

function normaliserCode(code) {
  const value = String(code ?? "").trim();

  return /^\d$/.test(value)
    ? value.padStart(2, "0")
    : value;
}

function codeFeature(feature) {
  return normaliserCode(feature?.properties?.code);
}

function estMetropolitain(feature) {
  const code = codeFeature(feature);

  return /^(0[1-9]|[1-8][0-9]|9[0-5]|2A|2B)$/.test(code);
}

function styleDepartement(selected = false, hovered = false) {
  return {
    color: selected
      ? "#72B7C4"
      : hovered
        ? "#9AB8A8"
        : "#819187",

    weight: selected
      ? 2.5
      : hovered
        ? 2
        : 1,

    opacity: 1,

    fillColor: selected
      ? "#245568"
      : hovered
        ? "#526F62"
        : "#354B40",

    fillOpacity: selected
      ? 0.48
      : hovered
        ? 0.38
        : 0.22,
  };
}

function styleCommune(selected = false, hovered = false) {
  return {
    color: selected
      ? "#72B7C4"
      : hovered
        ? "#A7C2B2"
        : "#A0ADA1",

    weight: selected
      ? 2
      : hovered
        ? 1.5
        : 0.7,

    opacity: 1,

    fillColor: selected
      ? "#28647A"
      : hovered
        ? "#526F62"
        : "#354B40",

    fillOpacity: selected
      ? 0.55
      : hovered
        ? 0.35
        : 0.18,
  };
}

function actualiserSelection(code, zoomer = true) {
  if (!geoJsonLayer || !map) return;

  const cible = code ? normaliserCode(code) : null;

  let departementTrouve = false;

  geoJsonLayer.eachLayer((layer) => {
    const selected =
      cible !== null &&
      codeFeature(layer.feature) === cible;

    layer.setStyle(styleDepartement(Boolean(selected)));

    if (selected) {
      departementTrouve = true;

      if (zoomer) {
        map.fitBounds(layer.getBounds(), {
          padding: [35, 35],
          maxZoom: 8,
        });
      }
    }
  });

  if (cible && !departementTrouve) {
    console.warn(
      "Département introuvable sur la carte :",
      cible
    );
  }

  if (!cible && boundsFrance && zoomer) {
    map.fitBounds(boundsFrance, {
      padding: [20, 20],
    });
  }
}

function actualiserSelectionCommune(code) {
  if (!communesLayer) return;

  const cible = code ? String(code) : null;

  communesLayer.eachLayer((layer) => {
    const codeCommune = String(
      layer.feature?.properties?.code ?? ""
    );

    const selected =
      cible !== null && codeCommune === cible;

    layer.setStyle(styleCommune(Boolean(selected)));
  });
}

function supprimerCommunes() {
  if (communesLayer && map) {
    map.removeLayer(communesLayer);
  }

  communesLayer = null;
}

function selectionnerSurCarte(feature) {
  const code = codeFeature(feature);
  const nom = feature.properties?.nom ?? "Inconnu";

  emit("select", code);

  console.log(
    "Département sélectionné :",
    code,
    nom
  );
}

function selectionnerCommuneSurCarte(feature) {
  const properties = feature.properties ?? {};
  const code = String(properties.code ?? "");

  if (!code) return;

  emit("select-commune", {
    code,
    nom: properties.nom ?? "Commune inconnue",
    codeDepartement: properties.codeDepartement ?? null,
    codeRegion: properties.codeRegion ?? null,
  });

  console.log(
    "Commune sélectionnée :",
    code,
    properties.nom
  );
}

async function chargerCommunes(codeDepartement) {
  const identifiantRequete = ++requeteCommunesId;

  erreurCommunes.value = "";
  chargementCommunes.value = true;

  supprimerCommunes();

  try {
    const url = new URL(
      "https://geo.api.gouv.fr/communes"
    );

    url.searchParams.set(
      "codeDepartement",
      codeDepartement
    );

    url.searchParams.set(
      "fields",
      "nom,code,codeDepartement,codeRegion"
    );

    url.searchParams.set("format", "geojson");
    url.searchParams.set("geometry", "contour");

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(
        `Impossible de charger les communes : HTTP ${response.status}`
      );
    }

    const geojson = await response.json();

    if (identifiantRequete !== requeteCommunesId) {
      return;
    }

    if (
      !geojson.features ||
      !Array.isArray(geojson.features) ||
      geojson.features.length === 0
    ) {
      throw new Error(
        "Aucune commune trouvée pour ce département."
      );
    }

    communesLayer = L.geoJSON(geojson, {
      pane: "communesPane",
      interactive: true,

      style: () => styleCommune(),

      onEachFeature: (feature, layer) => {
        const properties = feature.properties ?? {};
        const code = properties.code ?? "";
        const nom = properties.nom ?? "Commune inconnue";

        layer.bindTooltip(
          `${code} — ${nom}`,
          {
            sticky: true,
            direction: "top",
          }
        );

        layer.on("mouseover", () => {
          const selected =
            String(props.selectedCommuneCode) === String(code);

          layer.setStyle(styleCommune(selected, true));
        });

        layer.on("mouseout", () => {
          const selected =
            String(props.selectedCommuneCode) === String(code);

          layer.setStyle(styleCommune(selected));
        });

        layer.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          selectionnerCommuneSurCarte(feature);
        });
      },
    });

    communesLayer.addTo(map);
    communesLayer.bringToFront();

    const bounds = communesLayer.getBounds();

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [25, 25],
        maxZoom: 11,
      });
    }

    actualiserSelectionCommune(
      props.selectedCommuneCode
    );

    console.log(
      `${geojson.features.length} communes chargées pour le département ${codeDepartement}.`
    );
  } catch (error) {
    if (identifiantRequete !== requeteCommunesId) {
      return;
    }

    console.error(
      "Erreur de chargement des communes :",
      error
    );

    erreurCommunes.value =
      error.message ||
      "Impossible de charger les contours des communes.";
  } finally {
    if (identifiantRequete === requeteCommunesId) {
      chargementCommunes.value = false;
    }
  }
}

watch(
  () => props.selectedCode,
  async (code) => {
    if (!map) return;

    if (!code) {
      requeteCommunesId++;
      supprimerCommunes();

      erreurCommunes.value = "";
      chargementCommunes.value = false;

      actualiserSelection(null);
      return;
    }

    actualiserSelection(code);

    await chargerCommunes(normaliserCode(code));
  }
);

watch(
  () => props.selectedCommuneCode,
  (code) => {
    actualiserSelectionCommune(code);
  }
);

onMounted(async () => {
  try {
    map = L.map(mapElement.value, {
      zoomControl: true,
      scrollWheelZoom: true,
      preferCanvas: false,
    });

    // Panneau dédié aux communes, au-dessus des départements.
    map.createPane("communesPane");

    map.getPane("communesPane").style.zIndex = "450";
    map.getPane("communesPane").style.pointerEvents = "auto";

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }
    ).addTo(map);

    const response = await fetch(
      "/data/departements.geojson"
    );

    if (!response.ok) {
      throw new Error(
        `Chargement GeoJSON impossible : HTTP ${response.status}`
      );
    }

    const geojson = await response.json();

    if (
      !geojson.features ||
      !Array.isArray(geojson.features)
    ) {
      throw new Error(
        "Le fichier GeoJSON ne contient pas de liste de départements."
      );
    }

    console.log(
      "Départements présents dans le GeoJSON :",
      geojson.features.length
    );

    geoJsonLayer = L.geoJSON(geojson, {
      filter: estMetropolitain,
      interactive: true,
      style: () => styleDepartement(),

      onEachFeature: (feature, layer) => {
        const code = codeFeature(feature);
        const nom = feature.properties?.nom ?? "Inconnu";

        layer.bindTooltip(
          `${code} — ${nom}`,
          {
            sticky: true,
            direction: "top",
          }
        );

        layer.on("mouseover", () => {
          const selected =
            normaliserCode(props.selectedCode) === code;

          layer.setStyle(styleDepartement(selected, true));
        });

        layer.on("mouseout", () => {
          const selected =
            normaliserCode(props.selectedCode) === code;

          layer.setStyle(styleDepartement(selected));
        });

        layer.on("click", (event) => {
          L.DomEvent.stopPropagation(event);
          selectionnerSurCarte(feature);
        });
      },
    });

    geoJsonLayer.addTo(map);

    boundsFrance = geoJsonLayer.getBounds();

    if (boundsFrance.isValid()) {
      map.fitBounds(boundsFrance, {
        padding: [20, 20],
      });
    } else {
      map.setView(centreFrance, 6);
    }

    map.on("click", (event) => {
      console.log(
        "Clic sur le fond de la carte :",
        event.latlng
      );
    });

    await nextTick();
    map.invalidateSize();

    console.log(
      "Carte interactive initialisée correctement."
    );

    if (props.selectedCode) {
      actualiserSelection(props.selectedCode);

      await chargerCommunes(
        normaliserCode(props.selectedCode)
      );
    }
  } catch (error) {
    console.error(
      "Erreur pendant l'initialisation de la carte :",
      error
    );

    erreur.value =
      "Impossible d'initialiser la carte : " +
      error.message;
  }
});

onBeforeUnmount(() => {
  requeteCommunesId++;

  if (map) {
    map.remove();

    map = null;
    geoJsonLayer = null;
    communesLayer = null;
  }
});
</script>

<style scoped>
.map-container {
  position: relative;
  width: 100%;
}

#map {
  position: relative;
  width: 100%;
  height: 510px;
  border-radius: 16px;
  background: #101914;
  z-index: 1;
  cursor: grab;
}

#map:active {
  cursor: grabbing;
}

.map-error {
  position: absolute;
  inset: 20px;
  display: grid;
  place-items: center;
  padding: 20px;
  color: #f0c878;
  background: #101914;
  border: 1px solid #a88b58;
  border-radius: 8px;
  z-index: 1000;
  text-align: center;
}

.map-status {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 500;
  padding: 9px 14px;
  border: 1px solid #a88b58;
  border-radius: 8px;
  background: #17231b;
  color: #f0c878;
  font-size: 12px;
  pointer-events: none;
}

@media (max-width: 700px) {
  #map {
    height: 390px;
  }
}
</style>

