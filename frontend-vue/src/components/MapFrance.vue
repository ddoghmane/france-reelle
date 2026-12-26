
<template>
  <div class="map-container">
    <div ref="mapElement" id="map"></div>

    <div v-if="erreur" class="map-error">
      {{ erreur }}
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
});

const emit = defineEmits(["select"]);

const mapElement = ref(null);
const erreur = ref("");

let map = null;
let geoJsonLayer = null;
let boundsFrance = null;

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

function styleDepartement(
  selected = false,
  hovered = false
) {
  return {
    color: selected
      ? "#F0C878"
      : hovered
        ? "#E9D19A"
        : "#A9B49F",

    weight: selected
      ? 3
      : hovered
        ? 2.5
        : 1,

    opacity: 1,

    fillColor: selected
      ? "#C69B52"
      : hovered
        ? "#829778"
        : "#526C58",

    fillOpacity: selected
      ? 0.75
      : hovered
        ? 0.65
        : 0.42,
  };
}

function actualiserSelection(code, zoomer = true) {
  if (!geoJsonLayer || !map) return;

  const cible = code
    ? normaliserCode(code)
    : null;

  let departementTrouve = false;

  geoJsonLayer.eachLayer((layer) => {
    const selected =
      cible !== null &&
      codeFeature(layer.feature) === cible;

    layer.setStyle(
      styleDepartement(Boolean(selected))
    );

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

watch(
  () => props.selectedCode,
  (code) => {
    actualiserSelection(code);
  }
);

function selectionnerSurCarte(feature) {
  const code = codeFeature(feature);
  const nom = feature.properties?.nom ?? "Inconnu";

  console.log("Département cliqué :", code, nom);

  emit("select", code);
}

onMounted(async () => {
  try {
    map = L.map(mapElement.value, {
      zoomControl: true,
      scrollWheelZoom: true,
      preferCanvas: false,
    });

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

          layer.setStyle(
            styleDepartement(selected, true)
          );

          layer.bringToFront();
        });

        layer.on("mouseout", () => {
          const selected =
            normaliserCode(props.selectedCode) === code;

          layer.setStyle(
            styleDepartement(selected)
          );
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

    // Diagnostic : clic sur le fond de la carte.
    map.on("click", (event) => {
      console.log(
        "Clic sur le fond de la carte :",
        event.latlng
      );
    });

    actualiserSelection(props.selectedCode, false);

    await nextTick();

    map.invalidateSize();

    console.log(
      "Carte interactive initialisée correctement."
    );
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
  if (map) {
    map.remove();
    map = null;
    geoJsonLayer = null;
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

:deep(.leaflet-tooltip) {
  background: #17231b;
  color: #f2ead8;
  border: 1px solid #a88b58;
  border-radius: 6px;
  box-shadow: none;
  padding: 7px 10px;
}

@media (max-width: 600px) {
  #map {
    height: 390px;
  }
}
</style>
