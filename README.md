# France Réelle

### Observatoire cartographique et statistique des territoires français

France Réelle est une application web Full Stack permettant d'explorer les territoires français à travers une carte interactive, des données administratives et différents indicateurs statistiques, démographiques et territoriaux.

L'objectif est de centraliser et de visualiser des données publiques afin de faciliter la compréhension et la comparaison des territoires français.

---

## Fonctionnalités

### Cartographie interactive
- Affichage des départements français sur une carte interactive.
- Utilisation de Leaflet et de données géographiques GeoJSON.
- Exploration des territoires à partir de la carte.

### Données administratives
- Intégration du Code officiel géographique (COG) 2026.
- Organisation des régions, départements et communes.
- Gestion des entités administratives.

### Statistiques territoriales
- Consultation des indicateurs statistiques.
- Exploration à différentes échelles géographiques : commune, département et région.
- Visualisation des données avec Chart.js.

### Démographie
- Consultation des données démographiques de 2023.
- Indicateurs disponibles aux échelles nationale, régionale, départementale et communale.
- Analyse de la population et de la diversité démographique.

### Sécurité et délinquance
- Consultation d'indicateurs départementaux de sécurité.
- Exploitation de données de délinquance départementales de 2025.

### Comparaison territoriale
- Comparaison de territoires.
- Consultation des indicateurs disponibles selon l'échelle géographique et les données intégrées.

---

## Aperçu technique

### Architecture

```text
france-reelle/
├── backend-node/
│   ├── config/
│   ├── controllers/
│   ├── data/
│   │   ├── geographie/
│   │   └── sources/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   └── server.js
│
└── frontend-vue/
    ├── public/
    │   ├── data/
    │   └── geojson/
    └── src/
        ├── components/
        ├── services/
        └── App.vue
```

### Technologies utilisées

| Domaine | Technologies |
|---|---|
| Frontend | Vue.js 3, JavaScript |
| Cartographie | Leaflet, GeoJSON |
| Visualisation | Chart.js |
| Requêtes HTTP | Axios |
| Backend | Node.js, Express 5 |
| Base de données | MongoDB, Mongoose |
| Outils | Git, npm, Vite |

---

## API REST

Le backend expose plusieurs routes permettant d'accéder aux données territoriales.

| Méthode | Route | Description |
|---|---|---|
| GET | `/` | Informations générales sur l'API |
| GET | `/api/health` | État de l'API et de MongoDB |
| GET | `/api/territoires` | Liste des territoires |
| GET | `/api/territoires/:code` | Détail d'un territoire |
| GET | `/api/entites-administratives` | Liste des entités administratives |
| GET | `/api/entites-administratives/:code` | Détail d'une entité |
| GET | `/api/communes` | Liste des communes |
| GET | `/api/communes/:code` | Détail d'une commune |
| GET | `/api/statistiques` | Indicateurs statistiques |
| GET | `/api/statistiques/commune/:code` | Statistiques communales |
| GET | `/api/statistiques/departement/:code` | Statistiques départementales |
| GET | `/api/statistiques/region/:code` | Statistiques régionales |
| GET | `/api/securite/departement/:code` | Indicateurs de sécurité |
| GET | `/api/demographie/france/:code` | Données démographiques nationales |
| GET | `/api/demographie/region/:code` | Données démographiques régionales |
| GET | `/api/demographie/departement/:code` | Données démographiques départementales |
| GET | `/api/demographie/commune/:code` | Données démographiques communales |

---

## Sources de données

Le projet exploite plusieurs ensembles de données :

- **COG 2026** : organisation administrative et géographique des territoires.
- **Données démographiques 2023** : population et indicateurs démographiques.
- **Statistiques 2023** : indicateurs statistiques territoriaux.
- **Données de délinquance 2025** : indicateurs départementaux de sécurité.

Les scripts d'importation sont situés dans `backend-node/scripts/` :

- `import-cog-2026.js`
- `import-statistiques-2023.js`
- `import-demographie-2023.js`

Les imports sont exécutés séparément et ne sont pas lancés automatiquement au démarrage du serveur.

---

## Installation et lancement

### Prérequis

- Node.js
- npm
- MongoDB

### 1. Cloner le projet

```bash
git clone --branch feature/refonte-carte-reelle https://github.com/ddoghmane/france-reelle.git
cd france-reelle
```

### 2. Installer le backend

```bash
cd backend-node
npm install
cp .env.example .env
```

Configurer le fichier `.env` :

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/france_reelle
```

Démarrer MongoDB, puis lancer le backend :

```bash
npm start
```

API accessible sur `http://localhost:3000`.

### 3. Installer le frontend

Dans un second terminal :

```bash
cd ~/france-reelle/frontend-vue
npm install
npm run dev
```

Application accessible sur `http://localhost:5173`.

Le frontend utilise actuellement l'API à l'adresse `http://localhost:3000/api`.

### 4. Build de production

Depuis `frontend-vue` :

```bash
npm run build
```

Pour prévisualiser le build :

```bash
npm run preview
```

---

## Vérifications techniques

Le build de production du frontend a été exécuté avec succès :

- 87 modules transformés.
- Compilation Vite réussie.
- Fichiers de production générés dans `frontend-vue/dist`.

Le backend expose également un endpoint `/api/health` pour vérifier son état et sa connexion à MongoDB.

---

## Pistes d'amélioration

- Enrichir les indicateurs statistiques.
- Développer les comparaisons territoriales.
- Améliorer les performances de la cartographie.
- Documenter davantage les sources et traitements de données.
- Étendre les visualisations statistiques.

---

## Auteur

**Daoud Doghmane**

- GitHub : [@ddoghmane](https://github.com/ddoghmane)
- Projet : [France Réelle](https://github.com/ddoghmane/france-reelle)
- LinkedIn : [Daoud Doghmane](https://www.linkedin.com/in/daoud-doghmane-a68579198/)

---

*France Réelle — Explorer, comprendre et comparer les territoires français.*
