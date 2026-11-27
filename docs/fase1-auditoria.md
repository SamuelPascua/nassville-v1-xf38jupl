# nassville · Fase 1: auditoría, datos de Figma y plan

Fecha: 27-11-2026. Fuente de Figma: presentación «Indicaciones ajustes web» (11 diapositivas, todas revisadas en la vista pública).

---

## 1. Estado actual del proyecto

**Stack:** HTML, CSS y JS sin compilar (sin framework ni build). Three.js en local para el logo 3D. Servidor de desarrollo `serve.py` (puerto 5173). Publicación actual en GitHub Pages (rama `gh-pages`); fotos y vídeos fuera del repo (`.gitignore`).

| Pieza | Archivo | Qué hace |
|---|---|---|
| Página única | `index.html` | Hero (vídeo + logo 3D + aviso), El hilo (chat en un iPhone), Tienda («Lo que queda» + filtros + archivo «Agotado»), Vídeos, Conócenos, Redes, footer con newsletter |
| Datos | `js/data.js` | `products` (con `colorways`, `images`, `stock` por talla), `drops`, `chat`, `notes`, `films`, `social`. Todo de ejemplo |
| Lógica | `js/main.js` (2.028 líneas) | Render de hilo, tienda, archivo de agotados, filtros, vídeos, visor de producto («cartas»), bolsa, newsletter |
| Bolsa | `js/bag-store.js`, `js/cart.js`, `carrito.html` | Bolsa en localStorage, página de bolsa y formulario de envío |
| Pago | `js/checkout.js` | Punto de conexión preparado, **sin pasarela** (`provider: null`) |
| Sonido | `js/sfx.js` | Efectos sintetizados, con botón de silencio |
| Legales | `terminos.html`, `privacidad.html`, `cookies.html` | Redactados, con 20 huecos `[PENDIENTE]` marcados |
| Sistema de diseño | `DESIGN.md`, `css/styles.css` | Marino `#0f1233`, perla `#e4e4e8`, Big Shoulders Display + Instrument Serif |

**Cómo funcionan productos, tallas y stock:** cada producto tiene uno o más colores; cada color, su lista de fotos y `stock: { S: n, M: n, ... }`. `0` = agotada, `1–3` = «quedan pocas». Si todos los colores están a 0, el producto **sale de la tienda y va al archivo «Agotado»** (`renderShop`, main.js:740). Cada color agotado se convierte en una tarjeta pequeña con sello.

**La «ficha de producto» hoy no es una página:** es un diálogo a pantalla completa (`.pview`) con las fotos como cartas, el texto «Crewneck · Navy · 55 €» bajo el nombre y un botón «Elegir talla» que abre una hoja con las tallas. Es justo lo que el cliente pide cambiar.

**Responsive:** revisado en 1440 px y 390 px. Funciona; el chat dentro del iPhone es la pieza más compleja.

**Riesgos técnicos detectados**
- El dominio en el código es `nassville.com` (32 referencias: canonical, og, sitemap, robots, legales); Figma dice `nassville.store`.
- Hosting: Figma dice Hostinger; hoy se publica en GitHub Pages. Cobrar con tarjeta, Bizum y Apple Pay necesita una pasarela con parte de servidor (o un pago alojado por el proveedor).
- Fotos de tienda: casi no hay fotos de estudio. Ver tabla de fotos (§3).

---

## 2. Información real extraída de Figma (11 diapositivas)

| # | Diapositiva | Contenido |
|---|---|---|
| 1 | Portada | «Indicaciones ajustes web · Nassville Brand 2026». Un recuadro gris vacío (imagen sin poner) |
| 2 | Contexto | Ajustes e info obligatoria para la web 2026. Próximo lanzamiento: **Brazil and England Polo Shirt** |
| 3 | Información obligatoria | Titular: **Diego Pascua Zuñiga**. Email: **nassville.corporacion@gmail.com**. «NIF / CIF» y «Dirección completa» aparecen **solo como títulos, sin dato** |
| 4 | Envíos | España: **Correos estándar 3,10 €**. UE: **SEUR 6,10 €**. Fuera de la UE: **SEUR 10,20 €**. **Gratis en pedidos de más de 65 €**, nacionales e internacionales |
| 5 | Formas de pago | Pasarela con **Visa/Mastercard, Apple Pay, Bizum y PayPal**. Tienen **cuenta de PayPal activa** |
| 6 | Tienda | Precios, tallas y stock (tabla abajo) |
| 7 | Inventario nuevo drop | Brazil y England por talla (tabla abajo) |
| 8 | Dominio | **nassville.store**, comprado a través de **Hostinger** |
| 9 | Especificaciones | Feedback de usuarios positivo; ajustes pendientes en **tamaño de elementos y texto** (sin concretar cuáles) |
| 10 | Estructura | Web en **cuatro pantallas: Home, SHOP, ABOUT US, HELP**, además de búsqueda, carrito e inicio de sesión |
| 11 | Moodboard Home | Referencias: Palace, Stüssy, Scuffers y una cuarta tienda con logo de dos estrellas (Black Friday) |

No había notas del presentador visibles en la vista pública.

---

## 3. Inventario de productos

| Producto (Figma) | Precio Figma | Precio web | Tallas / stock Figma | Estado | En la web hoy |
|---|---|---|---|---|---|
| **Brazil England Collection (Nassville Sport)** — polo, colores Brazil y England | **45 €** | — (no existe) | Brazil S 9 · M 12 · L 7 · XL 2 / England S 9 · M 12 · L 7 · XL 1 (*ver duda 1*) | Novedad | No existe |
| **Toppings Sprite** | **27,00 €** | 35 € («Toppings») | 19 uds M · 6 uds L (S y XL: sin dato, *duda 2*) | Disponible | Disponible, stock inventado |
| **Works On Zip** | **55 €** | 75 € («NASS Zip-Up») | 4 uds XL | Disponible (solo XL) | Brown disponible, Olive agotado (*duda 3*) |
| **Losing Interest** | **35 €** | 55 € | — | **SOLD OUT** | Disponible ✗ |
| **50003** | **27,00 €** | 35 € | — | **SOLD OUT** | Agotado ✓ |
| **C.D Almozara (Nassville Sport)** | **25 €** | 60 € | — | **SOLD OUT** | Disponible ✗ |
| NASS Hoodie (washed grey) | — | 70 € | — | No aparece en Figma | Disponible (*duda 4*) |
| Mascu (figura) | — | 30 € | — | No aparece en Figma | Agotado (*duda 4*) |

Tallas de todos los modelos según Figma: **S, M, L, XL**.

**Fotos disponibles por producto (para la regla suelo → estudio → nada de calle)**

| Producto | Suelo / detalle | Estudio | Calle / campaña (→ Drops) |
|---|---|---|---|
| Losing Interest | DQ6awDBiDKX-4 (sobre el suelo) | DQ6ai3OCIwG-2, -4, -5, -3, DQ6awDBiDKX-3 | DQ6aqPhCNO7-7, DQ_jUEKCJ6J-5/-4, DQ_jUEKCJ6J, DSz7F5_iDeO |
| Works On Zip | DZF4fGhCOD9-3, -2, DZF4fGhCOD9 (detalle con montaje) | — | DZpqpVXiM4U(-2,-3), Dbdkoc_CCcC(-3), DYjpaJziJEB-2 |
| Toppings | DLfqI2MoGwb-2 (con texto encima), -3 (detalle) | DNJDF6FIfKv, -2 (con modelo, fondo neutro) | DNBLCdfoB7N, DaAwdtOCP5l-3 |
| 50003 | DGqSayZImc2 (con texto encima) | — | DIlode2oLMI(-2), DLfqKT4ILU7 |
| CD La Almozara | solo renders y pósters | — | — |
| Brazil & England | **ninguna** | **ninguna** | las 13 fotos de la carpeta nueva |

---

## 4. Información comercial y de pago

- **Envíos:** Correos 3,10 € (España, estándar) · SEUR 6,10 € (UE) · SEUR 10,20 € (fuera de la UE) · gratis desde 65 €.
- **Pago:** Visa/Mastercard, Apple Pay, Bizum, PayPal. Cuenta PayPal activa. **Pasarela concreta: sin nombrar.**
- **Devoluciones:** Figma no dice nada.
- **Newsletter:** Figma no dice nada.
- **Contradicción:** `terminos.html` dice hoy que solo se envía a península y Baleares; Figma dice UE e internacional.

---

## 5. Pendiente del cliente

**Datos legales (obligatorios para publicar)**
1. NIF de Diego Pascua Zuñiga (o CIF si hay sociedad) y confirmar si vende como autónomo o como sociedad.
2. Dirección completa del titular.
3. Registro Mercantil (solo si es sociedad).
4. Confirmar que nassville.corporacion@gmail.com es el email de atención al cliente que se publica.
5. Junta Arbitral de Consumo de Aragón: ¿adheridos o no?

**Pagos**
6. Qué pasarela: solo PayPal, o PayPal + otra para tarjeta/Bizum/Apple Pay (Bizum suele ir por el TPV del banco). Sin esto no se puede conectar `checkout.js`.

**Envíos y devoluciones**
7. Confirmar plazos de entrega por zona y si Canarias/Ceuta/Melilla cuentan como «nacional».
8. Condiciones de devolución (Figma no las trae) y **dirección de devoluciones**.

**Productos**
9. *Duda 1* — Brazil & England: «Inventario real» y «Encargadas» coinciden y todo está «Completado». ¿Son unidades a la venta o ya están reservadas/vendidas? ¿45 € cada polo?
10. *Duda 2* — Toppings Sprite: ¿S y XL agotadas?
11. *Duda 3* — ¿Works On Zip es la NASS Zip-Up de la web? ¿Qué color quedan las 4 XL (brown u olive)?
12. *Duda 4* — NASS Hoodie y Mascu: ¿se quitan de la tienda o se muestran como agotados?
13. **Fotos de producto en estudio / suelo** de Brazil, England, Works On Zip, 50003, Toppings (sin texto encima) y Almozara.
14. Guía de tallas (medidas por talla).

**Drops y contenido**
15. Fechas de los drops: 50003, Toppings, CD La Almozara, Mascu, Egipto, Actuamos primero, Works On Zip, Brazil & England.
16. Texto de cada drop: qué representa, inspiración, significado. Para Brazil & England, sobre todo.
17. **Último vídeo de Instagram** para el hero (archivo o enlace). No está en el proyecto.
18. Vídeo(s) del drop Brazil & England, si hay.
19. Comentarios reales de clientes (con permiso) para el chat, o decidir quitarlo.
20. Newsletter: Mailchimp, Brevo u otra.

**Decisiones**
21. **Dominio:** ¿nassville.store (Figma) o nassville.com (encargo)? ¿A nombre de quién está?
22. **Hosting:** ¿se publica en Hostinger?
23. **Menú:** Figma propone Home / Shop / About us / Help (+ búsqueda e inicio de sesión); el encargo dice Tienda / Drops / Conócenos. ¿Cuál manda?
24. «Ajustes de tamaño de elementos y texto» (diapositiva 9): ¿cuáles?

---

## 6. Contradicciones a resolver antes de implementar

| Tema | Web actual | Encargo | Figma |
|---|---|---|---|
| Dominio | nassville.com | nassville.com | **nassville.store** (Hostinger) |
| Menú | Drops · Tienda · Vídeos · Conócenos · Redes | Tienda · Drops · Conócenos | Home · Shop · About us · Help |
| Drops | sección principal «El hilo» | en el menú **y** dentro de Conócenos | no aparece |
| Losing Interest | 55 €, disponible | ejemplo de ficha con panel blanco | 35 €, **SOLD OUT** |
| Envíos | solo península y Baleares | — | UE e internacional |
| Cuenta de usuario | no hay | no se pide | «inicio de sesión estándar» |

**Propuesta para Drops:** una sola página/sección «Conócenos» con tres bloques (Marca → Drops → Redes) y el enlace «Drops» del menú llevando directamente al bloque Drops. Así se cumplen las dos cosas sin duplicar.

---

## 7. Cambios pedidos y su efecto en la arquitectura

| Cambio | Dónde | Tamaño |
|---|---|---|
| Menú Tienda / Drops / Conócenos; quitar Vídeos y Redes del menú | `index.html` (cabecera y hoja de menú), `main.js` `setupChrome` | Pequeño |
| Tienda justo después del hero | Reordenar secciones en `index.html` | Pequeño |
| Novedad primero, resto mezclado, sin filtros ni archivo | `renderShop` y `productCard` (main.js 735–1018), quitar `setupFilters`, chips, `.archive`; marcar `isNew` en `data.js` | Medio |
| Agotados mismo tamaño y estructura | Usar `productCard` también para agotados; quitar `soldcard` y sellos | Medio |
| Ficha: 2/3 fotos + 1/3 panel, tallas visibles, sin «Crewneck · Navy · 55 €» | Rehacer el diálogo `.pview` (o crear `producto.html?id=`) | **Grande** |
| Orden de fotos y sin calle en fichas | Separar en `data.js`: `images` (tienda) y `campaign` (drops) | Pequeño en código, depende de fotos |
| «El hilo» → Drops con storytelling, vídeos dentro | Nueva sección; reutiliza `drops` de `data.js` ampliado con `date`, `story`, `campaign`, `video` | Grande |
| Redes dentro de Conócenos; Conócenos sin texto centrado | `index.html` + CSS de `.about` / `.social` | Pequeño |
| Aviso a los 4 s que lleva a la novedad; quitar «Lo que queda» | `heroMessage` (main.js 1353) | Pequeño |
| Vídeo del hero | `assets/video/hero*.mp4` | Pequeño, pendiente del archivo |
| Datos reales y legales | `data.js`, `terminos.html`, `privacidad.html`, `index.html` | Medio, pendiente de datos |

**Recomendación técnica para la ficha:** convertirla en página propia (`producto.html?id=…`) en lugar de un diálogo. Ventajas: enlace compartible por Instagram/WhatsApp, botón atrás del navegador, SEO por producto y un layout 2/3–1/3 mucho más sencillo. El visor de cartas actual puede quedarse como zoom de foto.

---

## 8. Propuestas de mejora

1. **Ficha como página propia** (ver §7).
2. **Sin cuenta de usuario** pese a la diapositiva 10: con 6 productos, comprar como invitado convierte mejor y evita guardar contraseñas.
3. **Sin búsqueda**: con 6 productos no aporta.
4. **«Ayuda»** (de Figma) como bloque en el footer y en la ficha: envíos, devoluciones, guía de tallas, contacto. Cubre el «Help» sin añadir un cuarto botón al menú.
5. **Aviso a los 4 s, una vez por visita** (sessionStorage), se cierra solo y no sale si el visitante ya está en la tienda.
6. **Pasarela:** empezar con PayPal (cuenta ya activa; sus botones admiten tarjeta) y añadir Bizum después si el banco da TPV.
7. **Chat del hilo con comentarios inventados:** quitarlos o sustituirlos por reales antes de publicar (riesgo legal y de confianza).
8. **Fotos con texto encima** (Toppings, 50003) no sirven como foto de producto.

---

## 9. Plan por fases

| Fase | Contenido | Bloqueado por |
|---|---|---|
| 0 | Elegir propuestas A/B/C con el cliente. Resolver dominio, menú y dudas 1–4 | Cliente |
| 1 | Menú nuevo + orden de secciones + Conócenos (marca → drops → redes, texto alineado a la izquierda) | Decisión de menú |
| 2 | Tienda: novedad primero, mezcla, sin filtros ni archivo; datos reales de Figma | Dudas 1–4 |
| 3 | Ficha de producto (página propia, 2/3–1/3, tallas tachadas) | Propuesta A elegida; fotos de estudio |
| 4 | Drops (storytelling, vídeos, Brazil & England) | Propuesta B; textos y fechas |
| 5 | Hero con vídeo nuevo + aviso a los 4 s | Vídeo de Instagram; propuesta C |
| 6 | Legales y envíos con datos reales; dominio en todo el código | NIF, dirección, devoluciones, dominio |
| 7 | Pasarela de pago | Elección de pasarela y hosting |
| 8 | Pruebas en escritorio, tablet y móvil; publicación | — |

Todo en una rama de git aparte; `main` se queda como está hasta aprobar.

---

## 10. Propuestas visuales

Mockups en `propuestas/` (no tocan la web): `tienda.html?v=1|2|3`, `ficha.html?v=1|2|3`, `drops.html?v=1|2|3`, `aviso.html?v=1|2|3`. Capturas en `propuestas/capturas/` y presentación en `propuestas/presentacion.html`.

Recomendadas: **A1** (escaparate), **F1** (mosaico + panel blanco), **B1** (capítulos), **C3** (tarjeta con producto).

---

## 11. Decisiones tomadas (27-11-2026)

- **Dominio:** nassville.store (el que tienen en Hostinger). Hay que cambiar las 32 referencias a nassville.com.
- **Menú:** Shop · Drops · About Us. El logo hace de Home y sube arriba del todo.
- **Drops:** dentro de About Us (Marca → Drops → Redes) y con su botón propio en el menú.
- **Envíos:** se aplica Figma: España, UE y resto del mundo. Hay que corregir `terminos.html`.
- **Fotos de estudio de Brazil & England:** pendientes de recibir.
- Cambios, mejoras y plan de §7–§9: aprobados.
