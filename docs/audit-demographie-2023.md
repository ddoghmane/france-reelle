# Audit des données démographiques INSEE 2023

## Sources

- INSEE - Recensement de la population 2023.
- Archive immigration : `immigration_2023.zip`.
- Archive nationalité : `nationalite_2023.zip`.

## Résultat de l'import

| Géographie | Documents |
|---|---:|
| Communes (COM) | 34 858 |
| Arrondissements municipaux (ARM) | 45 |
| Départements (DEP) | 100 |
| Régions (REG) | 17 |
| France | 2 |
| **Total** | **35 022** |

## Contrôles

- Population France entière : 68 094 280.
- Population France métropolitaine : 66 165 815.
- Commune 01001 : 860 habitants.
- Les sources d'immigration et de nationalité sont rapprochées sur 35 022 géographies.
- Le contrôle à blanc confirme qu'aucune écriture MongoDB n'est effectuée.

## Couverture territoriale

Deux géographies du référentiel administratif ne sont pas présentes dans
les données importées :

- Région 06 : Mayotte.
- Département 976 : Mayotte.

Ces données ne sont pas fabriquées. Les géographies restent présentes
dans le référentiel administratif, mais les statistiques 2023 sont
signalées comme indisponibles pour cette source.

## Limites des tests

Le script `npm test` n'est pas configuré dans le backend :
le `package.json` contient encore le test placeholder `no test specified`.

Les contrôles réalisés comprennent la syntaxe Node.js, la lecture des
archives INSEE, le rapprochement des géographies et les vérifications API
et MongoDB.
