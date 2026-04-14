const contentFields = [
  {
    key: "inicio.texto_superior_hero",
    label: "Inicio - Texto superior",
    defaultValue: "Camarones 1901, La Paternal · Buenos Aires"
  },
  {
    key: "inicio.titulo_hero_linea_1",
    label: "Inicio - Título línea 1",
    defaultValue: "Cantina"
  },
  {
    key: "inicio.palabra_destacada_hero",
    label: "Inicio - Palabra destacada",
    defaultValue: "Italiana"
  },
  {
    key: "inicio.titulo_hero_linea_2",
    label: "Inicio - Título línea 2",
    defaultValue: "Chichilo"
  },
  {
    key: "inicio.bajada_hero",
    label: "Inicio - Bajada principal",
    defaultValue: "Cucina calabrese auténtica · Dal 1956"
  },
  {
    key: "inicio.descripcion_hero",
    label: "Inicio - Descripción principal",
    defaultValue:
      "Una familia para servirte. Las recetas de Reggio Calabria en el corazón de Buenos Aires, desde hace setenta años."
  },
  {
    key: "inicio.titulo_galeria",
    label: "Inicio - Título de galería",
    defaultValue: "Una cantina para mirar con hambre"
  },
  {
    key: "inicio.descripcion_galeria",
    label: "Inicio - Texto de galería",
    defaultValue:
      "Sumamos una página nueva con imágenes reales del salón y de algunos platos para que el sitio tenga más identidad visual."
  },
  {
    key: "reservas.titulo",
    label: "Reservas - Título",
    defaultValue: "Reservar una mesa"
  },
  {
    key: "reservas.aviso",
    label: "Reservas - Aviso",
    defaultValue:
      "Reservas con al menos un día de anticipación. También podés completar el formulario y el equipo te confirma por teléfono."
  },
  {
    key: "galeria.titulo",
    label: "Galería - Título",
    defaultValue: "Galería del lugar"
  },
  {
    key: "galeria.descripcion",
    label: "Galería - Descripción",
    defaultValue:
      "Fotos del salón y de platos reales para que los visitantes conozcan mejor la experiencia de Cantina Chichilo."
  },
  {
    key: "admin.texto_bienvenida",
    label: "Admin - Texto de bienvenida",
    defaultValue:
      "En este panel se pueden modificar titulos del sitio, actualizar imagenes y revisar las reservas enviadas por los clientes."
  }
];

const defaultSiteContent = contentFields.reduce((accumulator, field) => {
  accumulator[field.key] = field.defaultValue;
  return accumulator;
}, {});

const homeHighlights = [
  {
    accentClass: "stripe-verde",
    title: "Cocina calabresa",
    text: "Recetas de Reggio Calabria traídas a Buenos Aires. La misma sazón de siempre."
  },
  {
    accentClass: "stripe-bianco",
    title: "Familia desde 1956",
    text: "Atendido por sus dueños en cada servicio. Tres generaciones al frente."
  },
  {
    accentClass: "stripe-rosso",
    title: "Platos únicos",
    text: "Caracoles, ranas, mondongo y pasta fresca para una experiencia distinta."
  }
];

const homeHours = [
  {
    accentClass: "hor-card-accent-verde",
    serviceClass: "verde",
    service: "Almuerzos",
    days: "Sábados y domingos",
    time: "12:30 - 15:00",
    note: "Solo fines de semana al mediodía"
  },
  {
    accentClass: "hor-card-accent-rosso",
    serviceClass: "rosso",
    service: "Cenas",
    days: "Jueves, viernes y sábados",
    time: "20:30 - 23:30",
    note: "Abierto de noche tres días por semana"
  }
];

const homeSpecialties = [
  {
    number: "I",
    title: "Caracoles a la bordaleza",
    text: "El plato emblema de la casa."
  },
  {
    number: "II",
    title: "Ranas a la provenzal",
    text: "Un clásico difícil de encontrar en Buenos Aires."
  },
  {
    number: "III",
    title: "Fusiles al fierrito",
    text: "Pasta artesanal con técnica calabresa."
  },
  {
    number: "IV",
    title: "Mondongo a la italiana",
    text: "Receta familiar de cocción lenta."
  },
  {
    number: "V",
    title: "Tiramisú calabrés",
    text: "La versión propia de la familia Chichilo."
  },
  {
    number: "VI",
    title: "Paella Chichilo",
    text: "Con mariscos frescos del día."
  }
];

const menuSections = [
  {
    id: "entradas",
    label: "Entradas",
    items: [
      {
        name: "Caracoles a la bordaleza",
        badge: "Firma",
        badgeClass: "",
        description: "El plato emblema de la cantina."
      },
      {
        name: "Ranas a la provenzal",
        badge: "",
        badgeClass: "",
        description: "Con ajo, perejil y limón, salteadas a la perfección."
      },
      {
        name: "Mondongo a la italiana",
        badge: "",
        badgeClass: "",
        description: "Cocción lenta con verduras y especias italianas."
      },
      {
        name: "Riñones al vino blanco",
        badge: "",
        badgeClass: "",
        description: "Tiernos, en salsa de vino blanco con hierbas."
      },
      {
        name: "Picada italiana del mostrador",
        badge: "Del día",
        badgeClass: "verde",
        description: "Selección cambiante de especialidades caseras."
      }
    ]
  },
  {
    id: "pastas",
    label: "Pastas",
    items: [
      {
        name: "Fusiles al fierrito",
        badge: "Artesanal",
        badgeClass: "verde",
        description: "Pasta amasada a mano con técnica calabresa tradicional."
      },
      {
        name: "Tallarines al verdeo con longaniza",
        badge: "",
        badgeClass: "",
        description: "Con longaniza de Reggio Calabria."
      },
      {
        name: "Fusiles con brócolis, anchoas, garbanzos y hongos",
        badge: "",
        badgeClass: "",
        description: "Combinación bien casera de la casa."
      },
      {
        name: "Sorrentinos de mozzarella y jamón",
        badge: "Caseros",
        badgeClass: "verde",
        description: "Pasta rellena fresca, elaborada cada día."
      }
    ]
  },
  {
    id: "segundos",
    label: "Pescados y carnes",
    items: [
      {
        name: "Paella Chichilo",
        badge: "",
        badgeClass: "",
        description: "Con la selección de mariscos frescos del día."
      },
      {
        name: "Merluza al ajillo",
        badge: "",
        badgeClass: "",
        description: "Con aceite de oliva, ajo y perejil fresco."
      },
      {
        name: "Gambas al ajillo",
        badge: "",
        badgeClass: "",
        description: "Gambas frescas con aceite, ajo y guindilla."
      }
    ]
  },
  {
    id: "postres",
    label: "Postres",
    items: [
      {
        name: "Tiramisú calabrés",
        badge: "Firma",
        badgeClass: "",
        description: "La versión familiar de Chichilo, receta de la nonna."
      },
      {
        name: "Postre La Chicholina",
        badge: "",
        badgeClass: "",
        description: "Creación exclusiva de la casa."
      },
      {
        name: "Flan casero de puro huevo",
        badge: "",
        badgeClass: "",
        description: "Con dulce de leche y crema, receta artesanal."
      },
      {
        name: "Cerezas flambé con helado americana",
        badge: "",
        badgeClass: "",
        description: "Servidas al momento, con fuego a la vista."
      }
    ]
  }
];

const timelineItems = [
  {
    year: "1956",
    title: "Los comienzos",
    text: "La familia Chichilo abre sus puertas en Camarones 1901 con recetas traídas de Reggio Calabria."
  },
  {
    year: "1980",
    title: "Un clásico del barrio",
    text: "La cantina se convierte en un punto de referencia en La Paternal gracias al boca a boca."
  },
  {
    year: "2000",
    title: "Reconocimiento",
    text: "El restaurante gana prestigio como una de las cantinas italianas más auténticas de Buenos Aires."
  },
  {
    year: "Hoy",
    title: "La tercera generación",
    text: "Los nietos del fundador siguen al frente, manteniendo la identidad familiar y la cocina de siempre."
  }
];

const contactData = {
  address: "Camarones 1901",
  addressDetail: "esq. Terrero 2006 · La Paternal · CABA",
  phone: "4584-1263",
  phoneDetail: "Reservas con un día de anticipación",
  schedule: "Almuerzos: sábados y domingos · 12:30 a 15:00 | Cenas: jueves, viernes y sábados · 20:30 a 23:30",
  instagram: "@cantinachichilook",
  instagramDetail: "Solo informativo. Las reservas se toman por la web o por teléfono."
};

const galleryDefaults = [
  {
    title: "El salón de la cantina",
    description: "Vista del interior del restaurante con el mostrador y las mesas listas para recibir a los comensales.",
    imagePath: "/images/gallery/chichilo.jpg",
    sortOrder: 1
  },
  {
    title: "Flan casero con dulce de leche",
    description: "Uno de los postres más clásicos de la casa, servido con crema y mucho dulce de leche.",
    imagePath: "/images/gallery/chichilo2.jpg",
    sortOrder: 2
  },
  {
    title: "Antipasti y cocina del día",
    description: "Una selección bien casera de verduras y preparaciones tradicionales listas para salir a las mesas.",
    imagePath: "/images/gallery/chichilo3.jpg",
    sortOrder: 3
  },
  {
    title: "Flan casero de la casa",
    description: "Un flan grande, bien casero y con mucho caramelo, para mostrar uno de los clásicos dulces del restaurante.",
    imagePath: "/images/gallery/chichilo4.jpg",
    sortOrder: 4
  },
  {
    title: "Especialidades del restaurante",
    description: "Collage con platos emblemáticos de Cantina Chichilo para destacar la identidad de la carta.",
    imagePath: "/images/gallery/chichilo5.jpg",
    sortOrder: 5
  }
];

const reservationServices = [
  {
    value: "almuerzo",
    label: "Almuerzo · Sábados o domingos"
  },
  {
    value: "cena",
    label: "Cena · Jueves, viernes o sábados"
  }
];

const reservationSizes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const reservationStatuses = [
  {
    value: "pendiente",
    label: "Pendiente"
  },
  {
    value: "concretada",
    label: "Concretada"
  }
];

module.exports = {
  contactData,
  contentFields,
  defaultSiteContent,
  galleryDefaults,
  homeHighlights,
  homeHours,
  homeSpecialties,
  menuSections,
  reservationServices,
  reservationSizes,
  reservationStatuses,
  timelineItems
};
