/*
 * nassville® — datos de la tienda (v2, diciembre 2026).
 *
 * FUENTE: respuestas del cliente y su presentación «Indicaciones ajustes web».
 * Todo lo que el cliente aún no ha confirmado vale null y la web no lo
 * muestra (o lo muestra como «a consultar»). No rellenar con suposiciones.
 * Lista completa de lo pendiente: docs/v2-pendientes.md
 *
 * STOCK — se usan las UNIDADES REALES (lo que queda hoy), nunca las
 * «encargadas» (lo que se compró al principio):
 *   número > 0  disponible (1-3 = «quedan pocas»)
 *   0           agotada
 *   null        sin confirmar: se ve, no se puede comprar, se invita a escribir
 *
 * FOTOS — images: solo fotos de producto (estudio o suelo, sin texto ni
 * gráficos encima), en el orden en que se ven. Las de calle y campaña van en
 * los drops. provisional: true = foto en uso hasta que llegue la de estudio.
 */
window.NASS = {
  store: {
    domain: "nassville.store",
    email: "nassville.corporacion@gmail.com",   // confirmado por el cliente
    // métodos que el cliente usa hoy; la pasarela de la web AÚN NO está conectada
    payments: { methods: ["Visa", "Mastercard", "Apple Pay", "PayPal"], live: false },
    shipping: {
      freeFrom: 65,                               // gratis en pedidos de más de 65 €
      zones: [
        { id: "es", name: "España", carrier: "Correos", price: 3.10, days: null },
        { id: "eu", name: "Unión Europea", carrier: "SEUR", price: 6.10, days: null },
        { id: "world", name: "Resto del mundo", carrier: "SEUR", price: 10.20, days: null }
      ],
      islands: null                               // Canarias, Ceuta y Melilla: pendiente
    },
    returns: {
      days: 14,                                   // aceptado por el cliente
      buyerPaysReturn: true,
      exchanges: "return-and-reorder",           // cambio de talla = devolución + pedido nuevo
      defectiveCoveredByStore: true,
      address: null                               // pendiente del cliente
    },
    arbitration: false,                           // NO adheridos a la Junta Arbitral de Consumo de Aragón
    newsletter: { provider: null },               // Mailchimp / Brevo / otra: pendiente
    // aviso del último lanzamiento (C1 en móvil, C3 en ordenador), en ms
    // delay: ordenador; delayMobile: móvil (antes, para que se vea al entrar)
    launch: { product: "brazil-england", delay: 4000, delayMobile: 2200, duration: 10000 }
  },

  // guía de tallas: largo, ancho de pecho y largo de manga (cm) por talla.
  // null = el cliente aún no ha pasado las medidas
  sizeGuide: null,

  products: [
    {
      id: "brazil-england",
      name: "Brazil & England",
      type: "Polo shirt · Nassville Sport",
      isNew: true,
      drop: "brazil-england",
      price: 45,                                  // pendiente de confirmación definitiva
      colorways: [
        {
          name: "Brazil",
          images: ["BE-06.jpg", "BE-07.jpg", "BE-11.jpg"],
          provisional: true,
          tint: "#1f7a52",
          stock: { S: 9, M: 12, L: 7, XL: 2 }
        },
        {
          name: "England",
          images: ["BE-09.jpg", "BE-08.jpg", "BE-02.jpg"],
          provisional: true,
          tint: "#2b2f45",
          stock: { S: 9, M: 12, L: 7, XL: 1 }
        }
      ]
    },
    {
      id: "toppings-sprite",
      name: "Toppings Sprite",
      type: "Boxy tee",
      drop: "toppings",
      price: 27,
      colorways: [
        {
          name: "Cream",
          images: ["DNJDF6FIfKv-2.jpg", "DLfqI2MoGwb-3.jpg"],
          video: { src: "DNBLGHuIDVZ" },
          tint: "#2e9b55",
          stock: { S: null, M: 19, L: 6, XL: null }   // S y XL: pendiente de confirmar
        }
      ]
    },
    {
      id: "losing-interest",
      name: "Losing Interest",
      type: "Crewneck",
      price: 35,
      colorways: [
        {
          name: "Navy",
          images: ["DQ6awDBiDKX-4.jpg", "DQ6ai3OCIwG-2.jpg", "DQ6ai3OCIwG-4.jpg", "DQ6ai3OCIwG-5.jpg", "DQ6ai3OCIwG-3.jpg"],
          video: { src: "Dc6hz_ooqou" },
          tint: "#2a3a8c",
          stock: { S: 0, M: 0, L: 0, XL: 0 }
        }
      ]
    },
    {
      // «Works On Zip» de la presentación = la antigua «NASS Zip-Up»
      id: "works-on-zip-up",
      name: "Works On Zip Up",
      type: "Zip hoodie",
      drop: "works-on-zip-up",
      price: 55,
      colorways: [
        {
          name: "Brown washed",
          images: ["DZF4fGhCOD9-3.jpg", "DZF4fGhCOD9-2.jpg", "DZF4fGhCOD9.jpg"],
          video: { src: "DYUDJ-aR84h" },
          tint: "#7a5236",
          stock: { S: 0, M: 0, L: 0, XL: null }   // quedan 4 XL: falta saber si son brown u olive
        },
        {
          name: "Olive washed",
          images: ["DYUDHm_CC5l.jpg", "DYUDHQyiAkA-6.jpg", "DYUDHQyiAkA-3.jpg"],
          video: { src: "DYUDJ-aR84h" },
          tint: "#6f6a3c",
          stock: { S: 0, M: 0, L: 0, XL: null }
        }
      ]
    },
    {
      id: "50003",
      name: "50003",
      type: "Boxy tee",
      drop: "50003",
      price: 27,
      colorways: [
        {
          name: "Charcoal",
          images: ["DIlode2oLMI.jpg", "DIlode2oLMI-2.jpg", "DHJISclIC7f.jpg"],
          video: { src: "DL7bctRIjTd" },
          tint: "#4a4a55",
          stock: { S: 0, M: 0, L: 0, XL: 0 }
        }
      ]
    },
    {
      id: "cd-la-almozara",
      name: "CD La Almozara",
      type: "Equipación · Nassville Sport",
      drop: "almozara",
      price: 25,
      colorways: [
        {
          name: "Navy",
          images: ["DRCKPUsiIOW-3.jpg", "DRCKPUsiIOW-2.jpg", "DRCKPUsiIOW-4.jpg"],
          video: { src: "DQ6aekxiN1R" },
          tint: "#1e5bd6",
          stock: { S: 0, M: 0, L: 0, XL: 0 }
        }
      ]
    }
  ],

  /*
   * Fuera del catálogo (registro interno, no se muestra):
   * - NASS Hoodie (washed grey): el cliente confirma que no la tiene.
   * - Mascu: no es una prenda. Es un personaje de la marca y vive en el drop 04.
   */

  /*
   * Drops, del primero (01) al último. Lista y orden del cliente.
   * date, story, inspiration y concept: null hasta que el cliente los envíe.
   * La web solo pinta lo que tiene valor; nada de textos de relleno.
   */
  drops: [
    { id: "50003", title: "50003", date: null, story: null, inspiration: null, concept: null, product: "50003",
      images: ["DGqSayZImc2.jpg", "DIlode2oLMI.jpg", "DLfqKT4ILU7.jpg", "DGqSayZImc2-2.jpg", "DIlode2oLMI-2.jpg"],
      video: { src: "DL7bctRIjTd" } },
    { id: "toppings", title: "Toppings", date: null, story: null, inspiration: null, concept: null, product: "toppings-sprite",
      images: ["DNJDF6FIfKv-2.jpg", "DNBLCdfoB7N.jpg", "DLfqI2MoGwb-3.jpg", "DNJDF6FIfKv-3.jpg", "DLfqI2MoGwb-4.jpg"],
      video: { src: "DNBLGHuIDVZ" } },
    { id: "almozara", title: "CD La Almozara", date: null, story: null, inspiration: null, concept: null, product: "cd-la-almozara",
      images: ["DRCKPUsiIOW-2.jpg", "DRCKPUsiIOW.jpg", "DRCKPUsiIOW-3.jpg", "DRCKPUsiIOW-4.jpg"],
      video: { src: "DQ6aekxiN1R" } },
    { id: "mascu", title: "Mascu", kicker: "Personaje nassville", date: null, story: null, inspiration: null, concept: null, product: null,
      images: ["DRsAAoPiDvX-4.jpg", "DRsAAoPiDvX-3.jpg", "DRfVckdiCQq-3.jpg", "DRsAAoPiDvX-2.jpg"],
      video: { src: "DXjCCKQiGWc" } },
    { id: "egipto", title: "Egipto", date: null, story: null, inspiration: null, concept: null, product: null,
      images: ["DSz7F5_iDeO.jpg", "DSz7F5_iDeO-4.jpg", "DSz7F5_iDeO-2.jpg", "DSz7F5_iDeO-5.jpg"],
      video: { src: "DSz7F5_iDeO-6" } },
    { id: "actuamos-primero", title: "Actuamos primero", date: null, story: null, inspiration: null, concept: null, product: null,
      images: ["DaAwdtOCP5l.jpg", "DaAwdtOCP5l-2.jpg", "Dbdkoc_CCcC.jpg", "DaAwdtOCP5l-3.jpg", "Dbdkoc_CCcC-3.jpg"],
      video: null },
    { id: "works-on-zip-up", title: "Works On Zip Up", date: null, story: null, inspiration: null, concept: null, product: "works-on-zip-up",
      images: ["DYUDHQyiAkA-5.jpg", "DZF4fGhCOD9.jpg", "DYUDHQyiAkA-2.jpg", "DZpqpVXiM4U-3.jpg", "DYUDHQyiAkA-4.jpg"],
      video: { src: "DYUDJ-aR84h" } },
    { id: "brazil-england", title: "Brazil & England", kicker: "Nassville Sport", featured: true, date: null, story: null, inspiration: null, concept: null, product: "brazil-england",
      images: ["BE-03.jpg", "BE-09.jpg", "BE-07.jpg", "BE-13.jpg", "BE-01.jpg", "BE-10.jpg", "BE-02.jpg", "BE-12.jpg"],
      video: null }                                 // vídeo del drop: pendiente del cliente, si existe
  ],

  /* Vídeos de la marca (notas redondas y películas), dentro de About Us */
  notes: ["DSz7F5_iDeO-3", "DQ_jUEKCJ6J-8", "DXjCNpUiHGI-2", "DSSpv1FCEN-", "DK2M5QNoEAw", "DSz7F5_iDeO-6"],
  films: [
    { src: "Dc6hz_ooqou", title: "Losing Interest", note: "Película de campaña" },
    { src: "DdL5jSjIFfg", title: "End of season", note: "Thank you" },
    { src: "DQ6aekxiN1R", title: "No, yo no puedo", note: "Corto · Almozara y Losing Interest" }
  ],

  social: {
    instagram: "https://www.instagram.com/nassville.inc/",
    handle: "@nassville.inc",
    web: "nassville.store",
    feed: ["DQ6aqPhCNO7-2.jpg", "DZF4fGhCOD9-2.jpg", "DSz7F5_iDeO-4.jpg", "DNBLCdfoB7N-3.jpg", "DQ_jUEKCJ6J.jpg", "DYUDHm_CC5l-3.jpg", "DRJ8EnBiPA-.jpg", "Dbdkoc_CCcC-5.jpg", "DQ6awDBiDKX-5.jpg"]
  }
};
