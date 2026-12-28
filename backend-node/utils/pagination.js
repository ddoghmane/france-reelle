const { reponseErreur } = require("./apiResponse");

const LIMITE_PAR_DEFAUT = 100;
const LIMITE_MAXIMALE = 500;

function lireParametreEntier(valeur, defaut) {
  if (valeur === undefined) {
    return defaut;
  }

  if (
    typeof valeur !== "string" ||
    !/^[1-9]\d*$/.test(valeur)
  ) {
    return null;
  }

  const nombre = Number(valeur);

  return Number.isSafeInteger(nombre) ? nombre : null;
}

function lirePagination(query) {
  const page = lireParametreEntier(query.page, 1);
  const limit = lireParametreEntier(
    query.limit,
    LIMITE_PAR_DEFAUT
  );

  if (
    page === null ||
    limit === null ||
    limit > LIMITE_MAXIMALE ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    return null;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

function reponsePagination(page, limit, total) {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0
  };
}

function reponseErreurPagination(res) {
  return reponseErreur(
    res,
    400,
    "PAGINATION_INVALIDE",
    "Paramètres de pagination invalides.",
    {
      pagination: {
        pageParDefaut: 1,
        limiteParDefaut: LIMITE_PAR_DEFAUT,
        limiteMaximale: LIMITE_MAXIMALE
      }
    }
  );
}

module.exports = {
  LIMITE_PAR_DEFAUT,
  LIMITE_MAXIMALE,
  lirePagination,
  reponsePagination,
  reponseErreurPagination
};
