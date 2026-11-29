/**
 * ============================================================================
 * DON SMASH BURGERS - CATÁLOGO DE PRODUCTOS
 *
 * Cómo editar o agregar productos:
 * - id: identificador único (sin espacios)
 * - category: "Hamburguesas" | "Combos" | "Acompañantes" | "Bebidas" | "Postres"
 * - name: nombre visible en la tarjeta
 * - description: ingredientes o detalle corto
 * - price: número decimal (ej. 8.50)
 * - badges: arreglo opcional de etiquetas ("Más vendida", "Picante", "Vegetariana", etc.)
 * - image: URL de imagen única (rutas locales como "img/don-clasica.webp" (el script descargar_imagenes.py las genera))
 * - alt: texto alternativo descriptivo para accesibilidad
 * ============================================================================
 */
window.PRODUCTS = [
  // --- HAMBURGUESAS ---
  {
    id: "don-clasica",
    category: "Hamburguesas",
    name: "Don Clásica",
    description:
      "Doble carne smash con bordes crujientes, queso americano fundido, pickles, cebolla picada y nuestra salsa Don en brioche tostado.",
    price: 8.5,
    badges: ["Más vendida"],
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa Don Clásica con doble carne smash y queso derretido",
  },
  {
    id: "bandida-bbq",
    category: "Hamburguesas",
    name: "Bandida BBQ",
    description:
      "Doble carne smash, queso cheddar maduro, tocino crocante, aros de cebolla dorados y salsa BBQ ahumada de la casa.",
    price: 10.5,
    badges: ["Más vendida"],
    image:
      "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa Bandida BBQ con tocino crocante y salsa barbacoa",
  },
  {
    id: "volcan",
    category: "Hamburguesas",
    name: "Volcán",
    description:
      "Doble carne smash, queso pepper jack, rodajas de jalapeño fresco, salsa cremosa de chipotle y cebolla caramelizada.",
    price: 10.0,
    badges: ["Picante"],
    image:
      "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa picante Volcán con queso fundido y salsa chipotle",
  },
  {
    id: "trufa-negra",
    category: "Hamburguesas",
    name: "Trufa Negra",
    description:
      "Doble carne smash, queso suizo derretido, champiñones salteados a la mantequilla y mayonesa artesanal de trufa negra.",
    price: 12.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1607013251379-e6eecfffe234?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa gourmet Trufa Negra servida sobre tabla",
  },
  {
    id: "triple-rey",
    category: "Hamburguesas",
    name: "Triple Rey",
    description:
      "Triple carne smash, triple queso americano, tocino ahumado crocante y doble porción de salsa Don. Solo para valientes.",
    price: 13.5,
    badges: ["Solo para valientes"],
    image:
      "https://images.unsplash.com/photo-1757834787931-ddd70f3379a5?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa gigante Triple Rey con tres carnes y triple queso",
  },
  {
    id: "pollo-crujiente",
    category: "Hamburguesas",
    name: "Pollo Crujiente",
    description:
      "Pechuga de pollo empanizada súper crocante, coleslaw fresco, pickles de la casa y toque de miel picante.",
    price: 9.5,
    badges: ["Picante"],
    image:
      "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa de pollo crujiente con ensalada coleslaw y miel picante",
  },
  {
    id: "veggie-power",
    category: "Hamburguesas",
    name: "Veggie Power",
    description:
      "Medallón artesanal de lentejas y quinoa dorado a la plancha, aguacate fresco, tomate jugoso y mayonesa de cilantro.",
    price: 9.0,
    badges: ["Vegetariana"],
    image:
      "https://images.unsplash.com/photo-1788601405384-c749fb2147f9?auto=format&fit=crop&w=800&q=80",
    alt: "Hamburguesa vegetariana Veggie Power con vegetales frescos",
  },
  {
    id: "mini-smash-kids",
    category: "Hamburguesas",
    name: "Mini Smash Kids",
    description:
      "Una carne smash jugosa, queso americano suave en pan brioche mini acompañada de una porción de papas pequeñas.",
    price: 6.5,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1655017976671-08af99e66e5d?auto=format&fit=crop&w=800&q=80",
    alt: "Mini Smash Kids, hamburguesa pequeña con queso para niños",
  },

  // --- COMBOS ---
  {
    id: "combo-don",
    category: "Combos",
    name: "Combo Don",
    description:
      "Nuestra legendaria Don Clásica + porción de papas fritas crocantes + refresco bien frío.",
    price: 11.5,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1661667064032-901dbc46f1d2?auto=format&fit=crop&w=800&q=80",
    alt: "Combo Don con hamburguesa clásica y porción de papas fritas",
  },
  {
    id: "combo-bandida",
    category: "Combos",
    name: "Combo Bandida",
    description:
      "Bandida BBQ con tocino y aros de cebolla + papas fritas recién salidas + refresco a elección.",
    price: 13.5,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1785304968636-1037020dd551?auto=format&fit=crop&w=800&q=80",
    alt: "Combo Bandida BBQ con papas fritas doradas y bebida",
  },
  {
    id: "combo-duo",
    category: "Combos",
    name: "Combo Dúo",
    description:
      "2 hamburguesas a elegir (indícalas en notas) + papas grandes para compartir + 2 refrescos. ¡15% OFF fines de semana!",
    price: 24.0,
    badges: ["15% OFF Finde"],
    image:
      "https://images.unsplash.com/photo-1639031663212-27507c18ee84?auto=format&fit=crop&w=800&q=80",
    alt: "Combo Dúo con dos hamburguesas y papas fritas sobre la mesa",
  },

  // --- ACOMPAÑANTES ---
  {
    id: "papas-fritas",
    category: "Acompañantes",
    name: "Papas fritas",
    description:
      "Bastones de papa cortados al día, doble fritura crujiente y sal marina especiada de la casa.",
    price: 3.5,
    badges: ["Vegetariana"],
    image:
      "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=800&q=80",
    alt: "Porción de papas fritas crujientes recién hechas",
  },
  {
    id: "papas-queso-tocino",
    category: "Acompañantes",
    name: "Papas con queso y tocino",
    description:
      "Nuestras papas crujientes bañadas en salsa cheddar caliente y lluvia generosa de tocino ahumado.",
    price: 5.5,
    badges: ["Más vendida"],
    image:
      "https://images.unsplash.com/photo-1771818708792-d671ae9b4b46?auto=format&fit=crop&w=800&q=80",
    alt: "Papas fritas cubiertas con queso cheddar derretido y tocino",
  },
  {
    id: "aros-de-cebolla",
    category: "Acompañantes",
    name: "Aros de cebolla",
    description:
      "Aros gruesos de cebolla dulce con rebozado dorado extra crocante y dip de salsa Don.",
    price: 4.5,
    badges: ["Vegetariana"],
    image:
      "https://images.unsplash.com/photo-1630825533949-74f62f54553a?auto=format&fit=crop&w=800&q=80",
    alt: "Aros de cebolla rebozados dorados y crujientes",
  },
  {
    id: "nuggets-x8",
    category: "Acompañantes",
    name: "Nuggets x8",
    description:
      "8 piezas de pollo jugoso por dentro y súper crujiente por fuera. Incluye salsa BBQ o miel picante.",
    price: 5.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1762631884776-e1a2e5cd6d8d?auto=format&fit=crop&w=800&q=80",
    alt: "Nuggets de pollo crujientes acompañados de salsas",
  },

  // --- BEBIDAS ---
  {
    id: "refresco",
    category: "Bebidas",
    name: "Refresco",
    description:
      "Vaso o lata bien fría de 355 ml (cola, cola zero, naranja o lima-limón). Especifica tu sabor en notas.",
    price: 2.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1544241907-f3f1f5ded15a?auto=format&fit=crop&w=800&q=80",
    alt: "Refresco con hielo servido bien frío sin marca visible",
  },
  {
    id: "limonada-casa",
    category: "Bebidas",
    name: "Limonada de la casa",
    description:
      "Exprimida al momento con limones frescos, toque de menta y hielo picado.",
    price: 3.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1588625154565-0095dd17e483?auto=format&fit=crop&w=800&q=80",
    alt: "Jarra de limonada fresca de la casa",
  },
  {
    id: "malteada",
    category: "Bebidas",
    name: "Malteada",
    description:
      "Cremosa malteada artesanal de helado real: vainilla, chocolate o fresa. Elige tu sabor en notas.",
    price: 5.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1578499026669-d786fc5b872b?auto=format&fit=crop&w=800&q=80",
    alt: "Malteadas cremosas de vainilla, chocolate y fresa",
  },
  {
    id: "cerveza-artesanal",
    category: "Bebidas",
    name: "Cerveza artesanal",
    description:
      "Cerveza local bien fría (IPA lupulada o Golden Ale suave) ideal para maridar con smash burgers.",
    price: 4.5,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1649798558791-bf0edbc98e6b?auto=format&fit=crop&w=800&q=80",
    alt: "Vaso de cerveza artesanal servida bien fría",
  },

  // --- POSTRES ---
  {
    id: "brownie-helado",
    category: "Postres",
    name: "Brownie con helado",
    description:
      "Brownie tibio de chocolate intenso con bordes crocantes, bola de helado de vainilla y fudge caliente.",
    price: 5.0,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1586536573055-221091b85368?auto=format&fit=crop&w=800&q=80",
    alt: "Brownie tibio de chocolate servido con helado",
  },
  {
    id: "churros-chocolate",
    category: "Postres",
    name: "Churros con chocolate",
    description:
      "Churros crujientes espolvoreados con azúcar y canela, acompañados de salsa espesa de chocolate.",
    price: 4.5,
    badges: [],
    image:
      "https://images.unsplash.com/photo-1644575955753-6b699aa9d4f1?auto=format&fit=crop&w=800&q=80",
    alt: "Churros crujientes con salsa de chocolate",
  },
];
