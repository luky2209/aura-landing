const WHATSAPP_TEXT = encodeURIComponent(
  "Hola AURA, quiero conseguir una lata de AURA 01.",
);

export const CONTACT = {
  whatsapp: `https://wa.me/5491100000000?text=${WHATSAPP_TEXT}`,
  whatsappLabel: "11 0000-0000",
  instagram: "https://www.instagram.com/aura.demo/",
  instagramLabel: "@aura.demo",
};

export const PRODUCT = {
  code: "AURA 01",
  variant: "Chrome Citrus",
  claim: "Energía que se ve.",
  description:
    "Cítricos fríos, cromo líquido y 150 mg de cafeína. Cero azúcar, cero relleno. La versión más nítida de tu día, en 250 ml.",
  price: "$4.900",
  volume: "250 ml",
  edition: "Edición 001 / 2026",
  images: {
    front: "can-front",
    back: "can-back",
    frontAlt: "Frente de la lata AURA 01 Chrome Citrus sobre fondo oscuro",
    backAlt: "Dorso de la lata AURA 01 Chrome Citrus sobre fondo oscuro",
  },
  stats: [
    { value: "150", unit: "mg", label: "Cafeína" },
    { value: "0", unit: "g", label: "Azúcar" },
    { value: "25", unit: "kcal", label: "Energía" },
    { value: "200", unit: "mg", label: "L-Teanina" },
  ],
};

// Cada ingrediente define su carga relativa para el arco del dial (0–1).
// Es una intensidad visual: no se calcula desde la dosis porque mezcla mg y µg.
export const INGREDIENTS = [
  {
    name: "Taurina",
    dose: "1000 mg",
    role: "Impulso sostenido",
    load: 1,
  },
  {
    name: "Cafeína",
    dose: "150 mg",
    role: "Foco inmediato",
    load: 0.46,
  },
  {
    name: "L-Teanina",
    dose: "200 mg",
    role: "Calma lúcida",
    load: 0.52,
  },
  {
    name: "Electrolitos",
    dose: "500 mg",
    role: "Equilibrio",
    load: 0.74,
  },
  {
    name: "Ginseng",
    dose: "80 mg",
    role: "Resistencia",
    load: 0.34,
  },
  {
    name: "Vitamina B12",
    dose: "2.4 µg",
    role: "Chispa celular",
    load: 0.12,
  },
  {
    name: "Magnesio",
    dose: "60 mg",
    role: "Recuperación",
    load: 0.3,
  },
  {
    name: "Zinc",
    dose: "5 mg",
    role: "Defensa",
    load: 0.18,
  },
];

export const FLAVORS = [
  {
    code: "02",
    name: "Hyper Berry",
    notes: "Frutos rojos eléctricos, frambuesa negra y un filo cítrico.",
    profile: "Oscuro · Jugoso · Eléctrico",
    image: "flavour-hyper-berry",
    alt: "Lata AURA 02 Hyper Berry sobre fondo oscuro",
    accent: "#ff2d87",
  },
  {
    code: "03",
    name: "Cyber Mint",
    notes: "Menta fría, lima y un pulso metálico.",
    profile: "Fresco · Eléctrico · Nítido",
    image: "flavour-cyber-mint",
    alt: "Lata AURA 03 Cyber Mint sobre fondo oscuro",
    accent: "#7de8c4",
  },
];

export const NAV_ITEMS = [
  { label: "Manifiesto", href: "#manifiesto" },
  { label: "El objeto", href: "#producto" },
  { label: "La fórmula", href: "#formula" },
  { label: "Sabores", href: "#sabores" },
  { label: "Contacto", href: "#contacto" },
];

export const MARQUEE_WORDS = [
  "Cromo líquido",
  "Neón",
  "Foco",
  "Calma",
  "Sin azúcar",
  "Aura",
];
