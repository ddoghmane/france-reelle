function reponseErreur(
  res,
  status,
  codeErreur,
  message,
  details = {}
) {
  return res.status(status).json({
    message,
    ...details,
    codeErreur
  });
}

module.exports = {
  reponseErreur
};
