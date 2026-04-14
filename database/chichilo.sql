CREATE DATABASE IF NOT EXISTS cantina_chichilo
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cantina_chichilo;

CREATE TABLE IF NOT EXISTS administradores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL UNIQUE,
  hash_contrasena CHAR(64) NOT NULL,
  nombre_mostrar VARCHAR(100) NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contenido_sitio (
  id INT AUTO_INCREMENT PRIMARY KEY,
  clave_contenido VARCHAR(120) NOT NULL UNIQUE,
  etiqueta VARCHAR(150) NOT NULL,
  valor TEXT NOT NULL,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS imagenes_galeria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descripcion TEXT NOT NULL,
  ruta_imagen VARCHAR(255) NOT NULL,
  orden INT NOT NULL DEFAULT 0,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @base_actual = DATABASE();

SET @sql = IF(
  EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = @base_actual AND table_name = 'admins'),
  'INSERT IGNORE INTO administradores (usuario, hash_contrasena, nombre_mostrar, creado_en) SELECT username, password_hash, display_name, created_at FROM admins WHERE username <> ''root''',
  'SELECT "Sin tabla admins"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = @base_actual AND table_name = 'site_content'),
  'INSERT INTO contenido_sitio (clave_contenido, etiqueta, valor, actualizado_en)
   SELECT
     CASE content_key
       WHEN ''home.heroEyebrow'' THEN ''inicio.texto_superior_hero''
       WHEN ''home.heroTitleTop'' THEN ''inicio.titulo_hero_linea_1''
       WHEN ''home.heroAccent'' THEN ''inicio.palabra_destacada_hero''
       WHEN ''home.heroTitleBottom'' THEN ''inicio.titulo_hero_linea_2''
       WHEN ''home.heroTagline'' THEN ''inicio.bajada_hero''
       WHEN ''home.heroDescription'' THEN ''inicio.descripcion_hero''
       WHEN ''home.galleryTitle'' THEN ''inicio.titulo_galeria''
       WHEN ''home.galleryDescription'' THEN ''inicio.descripcion_galeria''
       WHEN ''reservations.title'' THEN ''reservas.titulo''
       WHEN ''reservations.notice'' THEN ''reservas.aviso''
       WHEN ''gallery.title'' THEN ''galeria.titulo''
       WHEN ''gallery.description'' THEN ''galeria.descripcion''
       WHEN ''admin.welcomeText'' THEN ''admin.texto_bienvenida''
       ELSE content_key
     END,
     label,
     value,
     updated_at
   FROM site_content sc
   WHERE NOT EXISTS (
     SELECT 1
     FROM contenido_sitio cs
     WHERE cs.clave_contenido =
       CASE sc.content_key
         WHEN ''home.heroEyebrow'' THEN ''inicio.texto_superior_hero''
         WHEN ''home.heroTitleTop'' THEN ''inicio.titulo_hero_linea_1''
         WHEN ''home.heroAccent'' THEN ''inicio.palabra_destacada_hero''
         WHEN ''home.heroTitleBottom'' THEN ''inicio.titulo_hero_linea_2''
         WHEN ''home.heroTagline'' THEN ''inicio.bajada_hero''
         WHEN ''home.heroDescription'' THEN ''inicio.descripcion_hero''
         WHEN ''home.galleryTitle'' THEN ''inicio.titulo_galeria''
         WHEN ''home.galleryDescription'' THEN ''inicio.descripcion_galeria''
         WHEN ''reservations.title'' THEN ''reservas.titulo''
         WHEN ''reservations.notice'' THEN ''reservas.aviso''
         WHEN ''gallery.title'' THEN ''galeria.titulo''
         WHEN ''gallery.description'' THEN ''galeria.descripcion''
         WHEN ''admin.welcomeText'' THEN ''admin.texto_bienvenida''
         ELSE sc.content_key
       END
   )',
  'SELECT "Sin tabla site_content"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = @base_actual AND table_name = 'gallery_images'),
  'INSERT INTO imagenes_galeria (titulo, descripcion, ruta_imagen, orden, creado_en)
   SELECT title, description, image_path, sort_order, created_at
   FROM gallery_images gi
   WHERE NOT EXISTS (
     SELECT 1
     FROM imagenes_galeria ig
     WHERE ig.ruta_imagen = gi.image_path
   )',
  'SELECT "Sin tabla gallery_images"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = @base_actual AND table_name = 'reservations'),
  'INSERT INTO reservas (nombre_completo, telefono, correo, fecha_reserva, tipo_servicio, cantidad_personas, notas, estado, creado_en)
   SELECT full_name, phone, email, reservation_date, service_type, party_size, notes, status, created_at
   FROM reservations r
   WHERE NOT EXISTS (
     SELECT 1
     FROM reservas s
     WHERE s.nombre_completo = r.full_name
       AND s.telefono = r.phone
       AND COALESCE(s.correo, '''') = COALESCE(r.email, '''')
       AND s.fecha_reserva = r.reservation_date
       AND s.tipo_servicio = r.service_type
       AND s.cantidad_personas = r.party_size
       AND COALESCE(s.notas, '''') = COALESCE(r.notes, '''')
   )',
  'SELECT "Sin tabla reservations"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

DROP TABLE IF EXISTS admins, site_content, gallery_images, reservations;

INSERT INTO administradores (usuario, hash_contrasena, nombre_mostrar)
VALUES ('galera', '99b6dfacbdcf42eebc0b04e1f4577d5be1e5a9e7daa500251c1a6271743fcd4d', 'Administrador')
ON DUPLICATE KEY UPDATE
  hash_contrasena = VALUES(hash_contrasena),
  nombre_mostrar = VALUES(nombre_mostrar);

DELETE FROM administradores WHERE usuario = 'root';

INSERT IGNORE INTO contenido_sitio (clave_contenido, etiqueta, valor) VALUES
('inicio.texto_superior_hero', 'Inicio - Texto superior', 'Camarones 1901, La Paternal · Buenos Aires'),
('inicio.titulo_hero_linea_1', 'Inicio - Título línea 1', 'Cantina'),
('inicio.palabra_destacada_hero', 'Inicio - Palabra destacada', 'Italiana'),
('inicio.titulo_hero_linea_2', 'Inicio - Título línea 2', 'Chichilo'),
('inicio.bajada_hero', 'Inicio - Bajada principal', 'Cucina calabrese auténtica · Dal 1956'),
('inicio.descripcion_hero', 'Inicio - Descripción principal', 'Una familia para servirte. Las recetas de Reggio Calabria en el corazón de Buenos Aires, desde hace setenta años.'),
('inicio.titulo_galeria', 'Inicio - Título de galería', 'Una cantina para mirar con hambre'),
('inicio.descripcion_galeria', 'Inicio - Texto de galería', 'Sumamos una página nueva con imágenes reales del salón y de algunos platos para que el sitio tenga más identidad visual.'),
('reservas.titulo', 'Reservas - Título', 'Reservar una mesa'),
('reservas.aviso', 'Reservas - Aviso', 'Reservas con al menos un día de anticipación. También podés completar el formulario y el equipo te confirma por teléfono.'),
('galeria.titulo', 'Galería - Título', 'Galería del lugar'),
('galeria.descripcion', 'Galería - Descripción', 'Fotos del salón y de platos reales para que los visitantes conozcan mejor la experiencia de Cantina Chichilo.'),
('admin.texto_bienvenida', 'Admin - Texto de bienvenida', 'En este panel se pueden modificar titulos del sitio, actualizar imagenes y revisar las reservas enviadas por los clientes.');

INSERT INTO imagenes_galeria (titulo, descripcion, ruta_imagen, orden)
SELECT * FROM (
  SELECT 'El salón de la cantina', 'Vista del interior del restaurante con el mostrador y las mesas listas para recibir a los comensales.', '/images/gallery/chichilo.jpg', 1
  UNION ALL
  SELECT 'Flan casero con dulce de leche', 'Uno de los postres más clásicos de la casa, servido con crema y mucho dulce de leche.', '/images/gallery/chichilo2.jpg', 2
  UNION ALL
  SELECT 'Antipasti y cocina del día', 'Una selección bien casera de verduras y preparaciones tradicionales listas para salir a las mesas.', '/images/gallery/chichilo3.jpg', 3
  UNION ALL
  SELECT 'Flan casero de la casa', 'Un flan grande, bien casero y con mucho caramelo, para mostrar uno de los clásicos dulces del restaurante.', '/images/gallery/chichilo4.jpg', 4
  UNION ALL
  SELECT 'Especialidades del restaurante', 'Collage con platos emblemáticos de Cantina Chichilo para destacar la identidad de la carta.', '/images/gallery/chichilo5.jpg', 5
) AS datos_iniciales
WHERE NOT EXISTS (SELECT 1 FROM imagenes_galeria);
