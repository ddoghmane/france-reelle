
<template>
  <div id="map"></div>
</template>

<script setup>
import { onMounted } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

onMounted(() => {
  const map = L.map("map").setView([46.603354, 1.888334], 6);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
    maxZoom: 19,
  }).addTo(map);
});
</script>

<style scoped>
#map {
  width: 100%;
  height: 700px;
  border-radius: 16px;
}

@media (max-width: 600px) {
  #map {
    height: 450px;
  }
}
</style>
