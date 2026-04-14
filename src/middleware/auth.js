function requireAdmin(req, res, next) {
  if (req.session && req.session.admin) {
    return next();
  }

  req.session.flash = {
    type: "error",
    message: "Tenés que iniciar sesión como administrador para entrar al panel."
  };

  return res.redirect("/galera/login");
}

module.exports = { requireAdmin };
