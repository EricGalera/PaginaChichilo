require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const multer = require("multer");

const { requireAdmin } = require("./src/middleware/auth");
const {
  createGalleryImage,
  createReservation,
  deleteGalleryImage,
  getContentEntries,
  getGalleryImages,
  getReservations,
  getSiteContentMap,
  initializeDatabase,
  updateContent,
  updateGalleryImage,
  updateReservationStatus,
  verifyAdmin
} = require("./src/config/db");
const {
  contactData,
  homeHighlights,
  homeHours,
  homeSpecialties,
  menuSections,
  reservationServices,
  reservationSizes,
  reservationStatuses,
  timelineItems
} = require("./src/data/siteData");

const app = express();
const port = Number(process.env.PORT || 3000);
const uploadDir = path.join(__dirname, "public", "uploads");
const ADMIN_LOGIN_PATH = "/galera/login";
const ADMIN_PANEL_PATH = "/galera/panel";
const ADMIN_RESERVATIONS_PATH = "/galera/reservas";

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname);
    const baseName = path
      .basename(file.originalname, extension)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    callback(null, `${Date.now()}-${baseName || "imagen"}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 4 * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new Error("Solo se permiten archivos de imagen."));
    }

    return callback(null, true);
  }
});

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "cantina_chichilo_secret",
    resave: false,
    saveUninitialized: false
  })
);

app.use((req, res, next) => {
  res.locals.currentYear = new Date().getFullYear();
  res.locals.adminSession = req.session.admin || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

function setFlash(req, type, message) {
  req.session.flash = { type, message };
}

function normalizeImagePath(file, manualPath, currentPath) {
  if (file) {
    return `/uploads/${file.filename}`;
  }

  if (manualPath && manualPath.trim()) {
    return manualPath.trim();
  }

  return currentPath;
}

function getAllowedReservationDays(serviceType) {
  if (serviceType === "almuerzo") {
    return [6, 0];
  }

  if (serviceType === "cena") {
    return [4, 5, 6];
  }

  return [];
}

function validateReservation(payload) {
  const fullName = String(payload.fullName || "").trim();
  const phone = String(payload.phone || "").trim();
  const email = String(payload.email || "").trim();
  const reservationDate = String(payload.reservationDate || "").trim();
  const serviceType = String(payload.serviceType || "").trim();
  const partySize = Number(payload.partySize || 0);
  const notes = String(payload.notes || "").trim();

  const errors = [];
  const allowedServices = reservationServices.map((service) => service.value);
  const selectedDate = new Date(`${reservationDate}T00:00:00`);
  const tomorrow = new Date();

  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (fullName.length < 3) {
    errors.push("Ingresá un nombre válido.");
  }

  if (phone.length < 6) {
    errors.push("Ingresá un teléfono válido.");
  }

  if (!allowedServices.includes(serviceType)) {
    errors.push("Elegí un servicio válido.");
  }

  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
    errors.push("La cantidad de personas debe ser entre 1 y 20.");
  }

  if (Number.isNaN(selectedDate.getTime()) || selectedDate < tomorrow) {
    errors.push("La fecha debe tener al menos un día de anticipación.");
  }

  if (
    !Number.isNaN(selectedDate.getTime()) &&
    selectedDate >= tomorrow &&
    allowedServices.includes(serviceType) &&
    !getAllowedReservationDays(serviceType).includes(selectedDate.getDay())
  ) {
    if (serviceType === "almuerzo") {
      errors.push("Para almuerzo solo se puede reservar sábados o domingos.");
    }

    if (serviceType === "cena") {
      errors.push("Para cena solo se puede reservar jueves, viernes o sábados.");
    }
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("El email no tiene un formato válido.");
  }

  return {
    errors,
    cleanData: {
      fullName,
      phone,
      email,
      reservationDate,
      serviceType,
      partySize,
      notes
    }
  };
}

function normalizeReservationStatus(value) {
  const status = String(value || "").trim();
  const allowedStatuses = reservationStatuses.map((option) => option.value);
  return allowedStatuses.includes(status) ? status : null;
}

async function renderPublicPage(res, view, options = {}) {
  const [content, galleryImages] = await Promise.all([
    getSiteContentMap(),
    getGalleryImages()
  ]);

  res.render(view, {
    content,
    galleryImages,
    ...options
  });
}

// Este bloque toma la reserva del formulario y decide si la guarda o devuelve error.
async function handleReservation(req, res, apiMode) {
  const { errors, cleanData } = validateReservation(req.body);

  if (errors.length > 0) {
    if (apiMode) {
      return res.status(400).json({
        ok: false,
        message: errors.join(" ")
      });
    }

    setFlash(req, "error", errors.join(" "));
    return res.redirect("/reservas.html");
  }

  await createReservation(cleanData);

  if (apiMode) {
    return res.json({
      ok: true,
      message: "Reserva guardada correctamente. El equipo se contactará para confirmarla."
    });
  }

  setFlash(
    req,
    "success",
    "Reserva guardada correctamente. El equipo se contactará para confirmarla."
  );
  return res.redirect("/reservas.html");
}

// Rutas públicas del sitio.
app.get(["/", "/inicio", "/inicio.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "index", {
      currentPage: "inicio",
      pageTitle: "Cantina Chichilo · Inicio",
      homeHighlights,
      homeHours,
      homeSpecialties
    });
  } catch (error) {
    next(error);
  }
});

app.get(["/menu", "/menu.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "menu", {
      currentPage: "menu",
      pageTitle: "Cantina Chichilo · Menú",
      menuSections
    });
  } catch (error) {
    next(error);
  }
});

app.get(["/reservas", "/reservas.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "reservas", {
      currentPage: "reservas",
      pageTitle: "Cantina Chichilo · Reservas",
      reservationServices,
      reservationSizes
    });
  } catch (error) {
    next(error);
  }
});

app.post("/reservas", async (req, res, next) => {
  try {
    await handleReservation(req, res, false);
  } catch (error) {
    next(error);
  }
});

app.post("/api/reservas", async (req, res, next) => {
  try {
    await handleReservation(req, res, true);
  } catch (error) {
    next(error);
  }
});

app.get(["/historia", "/historia.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "historia", {
      currentPage: "historia",
      pageTitle: "Cantina Chichilo · Historia",
      timelineItems
    });
  } catch (error) {
    next(error);
  }
});

app.get(["/contacto", "/contacto.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "contacto", {
      currentPage: "contacto",
      pageTitle: "Cantina Chichilo · Contacto",
      contactData
    });
  } catch (error) {
    next(error);
  }
});

app.get(["/galeria", "/galeria.html"], async (_req, res, next) => {
  try {
    await renderPublicPage(res, "galeria", {
      currentPage: "galeria",
      pageTitle: "Cantina Chichilo · Galería"
    });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/login", (_req, res) => {
  return res.redirect(ADMIN_LOGIN_PATH);
});

app.get("/admin", (_req, res) => {
  return res.redirect(ADMIN_LOGIN_PATH);
});

// Rutas privadas del panel de administración.
app.get(ADMIN_LOGIN_PATH, (req, res) => {
  if (req.session.admin) {
    return res.redirect(ADMIN_PANEL_PATH);
  }

  return res.render("admin/login", {
    currentPage: "",
    pageTitle: "Cantina Chichilo · Acceso privado"
  });
});

app.post(ADMIN_LOGIN_PATH, async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "").trim();
    const admin = await verifyAdmin(username, password);

    if (!admin) {
      setFlash(req, "error", "Usuario o contraseña incorrectos.");
      return res.redirect(ADMIN_LOGIN_PATH);
    }

    req.session.admin = admin;
    setFlash(req, "success", "Sesión iniciada correctamente.");
    return res.redirect(ADMIN_PANEL_PATH);
  } catch (error) {
    next(error);
  }
});

app.post("/galera/logout", requireAdmin, (req, res) => {
  req.session.destroy(() => {
    res.redirect(ADMIN_LOGIN_PATH);
  });
});

app.get(ADMIN_PANEL_PATH, requireAdmin, async (_req, res, next) => {
  try {
    const [content, contentEntries, galleryImages] = await Promise.all([
      getSiteContentMap(),
      getContentEntries(),
      getGalleryImages()
    ]);

    res.render("admin/dashboard", {
      content,
      contentEntries,
      currentPage: "",
      galleryImages,
      pageTitle: "Cantina Chichilo · Panel privado"
    });
  } catch (error) {
    next(error);
  }
});

app.get(ADMIN_RESERVATIONS_PATH, requireAdmin, async (_req, res, next) => {
  try {
    const [content, reservations] = await Promise.all([
      getSiteContentMap(),
      getReservations()
    ]);

    res.render("admin/reservas", {
      content,
      currentPage: "",
      pageTitle: "Cantina Chichilo · Reservas",
      reservationStatuses,
      reservations
    });
  } catch (error) {
    next(error);
  }
});

app.post("/galera/site-content/:contentKey", requireAdmin, async (req, res, next) => {
  try {
    const contentKey = req.params.contentKey;
    const newValue = String(req.body.value || "").trim();

    if (!newValue) {
      setFlash(req, "error", "El contenido no puede quedar vacío.");
      return res.redirect(ADMIN_PANEL_PATH);
    }

    await updateContent(contentKey, newValue);
    setFlash(req, "success", "Título actualizado correctamente.");
    return res.redirect(ADMIN_PANEL_PATH);
  } catch (error) {
    next(error);
  }
});

app.post(
  "/galera/gallery",
  requireAdmin,
  upload.single("newImage"),
  async (req, res, next) => {
    try {
      const title = String(req.body.title || "").trim();
      const description = String(req.body.description || "").trim();
      const manualPath = String(req.body.manualImagePath || "").trim();
      const sortOrder = Number(req.body.sortOrder || 0);

      if (!title || !description) {
        setFlash(req, "error", "La nueva imagen necesita título y descripción.");
        return res.redirect(ADMIN_PANEL_PATH);
      }

      const imagePath = normalizeImagePath(req.file, manualPath, "");

      if (!imagePath) {
        setFlash(req, "error", "Tenés que subir una imagen o indicar una ruta manual.");
        return res.redirect(ADMIN_PANEL_PATH);
      }

      await createGalleryImage({
        title,
        description,
        imagePath,
        sortOrder
      });

      setFlash(req, "success", "Imagen agregada a la galería.");
      return res.redirect(ADMIN_PANEL_PATH);
    } catch (error) {
      next(error);
    }
  }
);

app.post(
  "/galera/gallery/:id",
  requireAdmin,
  upload.single("newImage"),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const title = String(req.body.title || "").trim();
      const description = String(req.body.description || "").trim();
      const manualPath = String(req.body.manualImagePath || "").trim();
      const currentPath = String(req.body.currentImagePath || "").trim();
      const sortOrder = Number(req.body.sortOrder || 0);

      if (!id || !title || !description) {
        setFlash(req, "error", "La imagen necesita título y descripción.");
        return res.redirect(ADMIN_PANEL_PATH);
      }

      await updateGalleryImage(id, {
        title,
        description,
        imagePath: normalizeImagePath(req.file, manualPath, currentPath),
        sortOrder
      });

      setFlash(req, "success", "Imagen actualizada correctamente.");
      return res.redirect(ADMIN_PANEL_PATH);
    } catch (error) {
      next(error);
    }
  }
);

app.post("/galera/gallery/:id/delete", requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!id) {
      setFlash(req, "error", "No se pudo identificar la imagen a eliminar.");
      return res.redirect(ADMIN_PANEL_PATH);
    }

    await deleteGalleryImage(id);
    setFlash(req, "success", "Imagen eliminada de la galería.");
    return res.redirect(ADMIN_PANEL_PATH);
  } catch (error) {
    next(error);
  }
});

app.post("/galera/reservas/:id/estado", requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = normalizeReservationStatus(req.body.status);

    if (!id || !status) {
      setFlash(req, "error", "No se pudo actualizar el estado de la reserva.");
      return res.redirect(ADMIN_RESERVATIONS_PATH);
    }

    await updateReservationStatus(id, status);
    setFlash(req, "success", "Estado de la reserva actualizado.");
    return res.redirect(ADMIN_RESERVATIONS_PATH);
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, _next) => {
  console.error(error);

  if (req.path.startsWith("/api/")) {
    return res.status(500).json({
      ok: false,
      message: "Ocurrió un error interno. Revisá la conexión con MySQL o la configuración del proyecto."
    });
  }

  return res.status(500).render("error", {
    currentPage: "",
    pageTitle: "Cantina Chichilo · Error",
    errorMessage:
      "Ocurrió un error al cargar la página. Revisá que MySQL esté iniciado y que la base de datos exista."
  });
});

initializeDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Servidor listo en http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error(
      "No se pudo iniciar la aplicación:",
      error.code || error.message || "Error desconocido de MySQL"
    );
    process.exit(1);
  });
