const crypto = require("crypto");
const mysql = require("mysql2/promise");
const {
  contentFields,
  defaultSiteContent,
  galleryDefaults
} = require("../data/siteData");

let pool;

function createPoolConfig(includeDatabase) {
  const config = {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };

  if (includeDatabase) {
    config.database = process.env.DB_NAME || "cantina_chichilo";
  }

  return config;
}

function getPool() {
  if (!pool) {
    pool = mysql.createPool(createPoolConfig(true));
  }

  return pool;
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

const legacyContentKeyMap = {
  "home.heroEyebrow": "inicio.texto_superior_hero",
  "home.heroTitleTop": "inicio.titulo_hero_linea_1",
  "home.heroAccent": "inicio.palabra_destacada_hero",
  "home.heroTitleBottom": "inicio.titulo_hero_linea_2",
  "home.heroTagline": "inicio.bajada_hero",
  "home.heroDescription": "inicio.descripcion_hero",
  "home.galleryTitle": "inicio.titulo_galeria",
  "home.galleryDescription": "inicio.descripcion_galeria",
  "reservations.title": "reservas.titulo",
  "reservations.notice": "reservas.aviso",
  "gallery.title": "galeria.titulo",
  "gallery.description": "galeria.descripcion",
  "admin.welcomeText": "admin.texto_bienvenida"
};

function mapLegacyContentKey(contentKey) {
  return legacyContentKeyMap[contentKey] || contentKey;
}

async function tableExists(connection, tableName) {
  const [rows] = await connection.query(
    `
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = DATABASE() AND table_name = ?
      LIMIT 1
    `,
    [tableName]
  );

  return rows.length > 0;
}

// Si quedaron tablas viejas en inglés, las fusionamos con las tablas en español y luego las eliminamos.
async function cleanupLegacyEnglishSchema(connection) {
  const hasLegacyAdmins = await tableExists(connection, "admins");
  const hasLegacyContent = await tableExists(connection, "site_content");
  const hasLegacyGallery = await tableExists(connection, "gallery_images");
  const hasLegacyReservations = await tableExists(connection, "reservations");

  if (hasLegacyAdmins) {
    await connection.query(`
      INSERT IGNORE INTO administradores (usuario, hash_contrasena, nombre_mostrar, creado_en)
      SELECT username, password_hash, display_name, created_at
      FROM admins
      WHERE username <> 'root'
    `);
  }

  if (hasLegacyContent) {
    const [legacyContentRows] = await connection.query(`
      SELECT content_key, label, value, updated_at
      FROM site_content
      ORDER BY id ASC
    `);

    for (const row of legacyContentRows) {
      const spanishKey = mapLegacyContentKey(row.content_key);
      const [existingRows] = await connection.query(
        `
          SELECT id
          FROM contenido_sitio
          WHERE clave_contenido = ?
          LIMIT 1
        `,
        [spanishKey]
      );

      if (existingRows.length === 0) {
        await connection.query(
          `
            INSERT INTO contenido_sitio (clave_contenido, etiqueta, valor, actualizado_en)
            VALUES (?, ?, ?, ?)
          `,
          [spanishKey, row.label, row.value, row.updated_at]
        );
      }
    }
  }

  if (hasLegacyGallery) {
    await connection.query(`
      INSERT INTO imagenes_galeria (titulo, descripcion, ruta_imagen, orden, creado_en)
      SELECT g.title, g.description, g.image_path, g.sort_order, g.created_at
      FROM gallery_images g
      WHERE NOT EXISTS (
        SELECT 1
        FROM imagenes_galeria i
        WHERE i.ruta_imagen = g.image_path
      )
    `);
  }

  if (hasLegacyReservations) {
    await connection.query(`
      INSERT INTO reservas (
        nombre_completo,
        telefono,
        correo,
        fecha_reserva,
        tipo_servicio,
        cantidad_personas,
        notas,
        estado,
        creado_en
      )
      SELECT
        r.full_name,
        r.phone,
        r.email,
        r.reservation_date,
        r.service_type,
        r.party_size,
        r.notes,
        r.status,
        r.created_at
      FROM reservations r
      WHERE NOT EXISTS (
        SELECT 1
        FROM reservas s
        WHERE s.nombre_completo = r.full_name
          AND s.telefono = r.phone
          AND COALESCE(s.correo, '') = COALESCE(r.email, '')
          AND s.fecha_reserva = r.reservation_date
          AND s.tipo_servicio = r.service_type
          AND s.cantidad_personas = r.party_size
          AND COALESCE(s.notas, '') = COALESCE(r.notes, '')
      )
    `);
  }

  if (hasLegacyAdmins || hasLegacyContent || hasLegacyGallery || hasLegacyReservations) {
    await connection.query("DROP TABLE IF EXISTS admins, site_content, gallery_images, reservations");
  }
}

// Si la base o las tablas no existen, este bloque las crea automáticamente.
async function initializeDatabase() {
  const databaseName = process.env.DB_NAME || "cantina_chichilo";
  const defaultAdminUser = process.env.ADMIN_DEFAULT_USER || "galera";
  const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || "Tecnicacinco5@";
  const adminDisplayName = process.env.ADMIN_DISPLAY_NAME || "Administrador";
  const adminWelcomeText =
    "En este panel se pueden modificar titulos del sitio, actualizar imagenes y revisar las reservas enviadas por los clientes.";
  const legacyAdminWelcomeTexts = [
    "Desde este panel el usuario root puede modificar títulos del sitio, actualizar imágenes y revisar las reservas enviadas por los clientes.",
    "Desde este panel el usuario galera puede modificar títulos del sitio, actualizar imágenes y revisar las reservas enviadas por los clientes."
  ];
  const bootstrapConnection = await mysql.createConnection(createPoolConfig(false));

  await bootstrapConnection.query(
    `CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConnection.end();

  pool = mysql.createPool(createPoolConfig(true));
  const connection = await getPool().getConnection();

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS administradores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario VARCHAR(50) NOT NULL UNIQUE,
        hash_contrasena CHAR(64) NOT NULL,
        nombre_mostrar VARCHAR(100) NOT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS contenido_sitio (
        id INT AUTO_INCREMENT PRIMARY KEY,
        clave_contenido VARCHAR(120) NOT NULL UNIQUE,
        etiqueta VARCHAR(150) NOT NULL,
        valor TEXT NOT NULL,
        actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS imagenes_galeria (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(150) NOT NULL,
        descripcion TEXT NOT NULL,
        ruta_imagen VARCHAR(255) NOT NULL,
        orden INT NOT NULL DEFAULT 0,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS reservas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre_completo VARCHAR(120) NOT NULL,
        telefono VARCHAR(50) NOT NULL,
        correo VARCHAR(120) NULL,
        fecha_reserva DATE NOT NULL,
        tipo_servicio VARCHAR(20) NOT NULL,
        cantidad_personas INT NOT NULL,
        notas TEXT NULL,
        estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await cleanupLegacyEnglishSchema(connection);

    await connection.query(
      `
        INSERT INTO administradores (usuario, hash_contrasena, nombre_mostrar)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          hash_contrasena = VALUES(hash_contrasena),
          nombre_mostrar = VALUES(nombre_mostrar)
      `,
      [defaultAdminUser, hashPassword(defaultPassword), adminDisplayName]
    );

    if (defaultAdminUser !== "root") {
      await connection.query("DELETE FROM administradores WHERE usuario = 'root'");
    }

    for (const field of contentFields) {
      await connection.query(
        `
          INSERT IGNORE INTO contenido_sitio (clave_contenido, etiqueta, valor)
          VALUES (?, ?, ?)
        `,
        [field.key, field.label, field.defaultValue]
      );
    }

    const [adminTextRows] = await connection.query(
      `
        SELECT valor
        FROM contenido_sitio
        WHERE clave_contenido = 'admin.texto_bienvenida'
        LIMIT 1
      `
    );

    if (
      adminTextRows.length === 0 ||
      legacyAdminWelcomeTexts.includes(adminTextRows[0].valor)
    ) {
      await connection.query(
        `
          UPDATE contenido_sitio
          SET valor = ?
          WHERE clave_contenido = 'admin.texto_bienvenida'
        `,
        [adminWelcomeText]
      );
    }

    for (const item of galleryDefaults) {
      const [existingRows] = await connection.query(
        `
          SELECT id
          FROM imagenes_galeria
          WHERE ruta_imagen = ?
          LIMIT 1
        `,
        [item.imagePath]
      );

      if (existingRows.length === 0) {
        await connection.query(
          `
            INSERT INTO imagenes_galeria (titulo, descripcion, ruta_imagen, orden)
            VALUES (?, ?, ?, ?)
          `,
          [item.title, item.description, item.imagePath, item.sortOrder]
        );
      }
    }

    await connection.query(
      `
        UPDATE imagenes_galeria
        SET titulo = ?, descripcion = ?
        WHERE ruta_imagen = ? AND titulo = ?
      `,
      [
        "Flan casero de la casa",
        "Un flan grande, bien casero y con mucho caramelo, para mostrar uno de los clásicos dulces del restaurante.",
        "/images/gallery/chichilo4.jpg",
        "Postre helado de la casa"
      ]
    );
  } finally {
    connection.release();
  }
}

async function getSiteContentMap() {
  const [rows] = await getPool().query(
    "SELECT clave_contenido, valor FROM contenido_sitio ORDER BY clave_contenido ASC"
  );

  const contentMap = { ...defaultSiteContent };

  rows.forEach((row) => {
    contentMap[row.clave_contenido] = row.valor;
  });

  return contentMap;
}

async function getContentEntries() {
  const [rows] = await getPool().query(
    "SELECT clave_contenido, etiqueta, valor, actualizado_en FROM contenido_sitio ORDER BY etiqueta ASC"
  );
  return rows;
}

async function getGalleryImages() {
  const [rows] = await getPool().query(
    "SELECT id, titulo, descripcion, ruta_imagen, orden, creado_en FROM imagenes_galeria ORDER BY orden ASC, id ASC"
  );
  return rows;
}

async function getReservations() {
  const [rows] = await getPool().query(
    `
      SELECT
        id,
        nombre_completo,
        telefono,
        correo,
        DATE_FORMAT(fecha_reserva, '%Y-%m-%d') AS fecha_reserva,
        tipo_servicio,
        cantidad_personas,
        notas,
        estado,
        DATE_FORMAT(creado_en, '%Y-%m-%d %H:%i') AS creado_en
      FROM reservas
      ORDER BY fecha_reserva ASC, creado_en DESC
    `
  );
  return rows;
}

async function createReservation(data) {
  const [result] = await getPool().query(
    `
      INSERT INTO reservas (nombre_completo, telefono, correo, fecha_reserva, tipo_servicio, cantidad_personas, notas)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.fullName,
      data.phone,
      data.email || null,
      data.reservationDate,
      data.serviceType,
      data.partySize,
      data.notes || null
    ]
  );

  return result.insertId;
}

async function updateReservationStatus(id, status) {
  await getPool().query("UPDATE reservas SET estado = ? WHERE id = ?", [status, id]);
}

async function updateContent(contentKey, value) {
  await getPool().query("UPDATE contenido_sitio SET valor = ? WHERE clave_contenido = ?", [
    value,
    contentKey
  ]);
}

async function verifyAdmin(username, password) {
  const [rows] = await getPool().query(
    `
      SELECT id, usuario, nombre_mostrar
      FROM administradores
      WHERE usuario = ? AND hash_contrasena = ?
      LIMIT 1
    `,
    [username, hashPassword(password)]
  );

  return rows[0] || null;
}

async function updateGalleryImage(id, data) {
  await getPool().query(
    `
      UPDATE imagenes_galeria
      SET titulo = ?, descripcion = ?, ruta_imagen = ?, orden = ?
      WHERE id = ?
    `,
    [data.title, data.description, data.imagePath, data.sortOrder, id]
  );
}

async function createGalleryImage(data) {
  await getPool().query(
    `
      INSERT INTO imagenes_galeria (titulo, descripcion, ruta_imagen, orden)
      VALUES (?, ?, ?, ?)
    `,
    [data.title, data.description, data.imagePath, data.sortOrder]
  );
}

async function deleteGalleryImage(id) {
  await getPool().query("DELETE FROM imagenes_galeria WHERE id = ?", [id]);
}

module.exports = {
  createGalleryImage,
  createReservation,
  deleteGalleryImage,
  getContentEntries,
  getGalleryImages,
  getReservations,
  getSiteContentMap,
  hashPassword,
  initializeDatabase,
  updateContent,
  updateGalleryImage,
  updateReservationStatus,
  verifyAdmin
};
