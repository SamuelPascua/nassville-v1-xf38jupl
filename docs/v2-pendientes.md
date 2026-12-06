# nassville v2 — información pendiente del cliente

Actualizado: 6 de diciembre de 2026. Rama `v2`.

Regla de la web: lo que el cliente no ha confirmado vale `null` en `js/data.js` y **no se muestra**
(o se muestra como «a consultar» / «pendiente de confirmar»). Nada se rellena con suposiciones.
Para ver en los drops los huecos que esperan contenido (fecha, historia…), abre la portada con `?huecos`.

Leyenda — **Bloquea**: impide abrir la tienda al público. **Seguimos**: se puede seguir trabajando
y enseñando la web mientras tanto.

## Legal y titular

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Quién es el titular (nombre de la persona responsable mientras no haya empresa ni alta de autónomo) | `terminos.html` (datos del titular, formulario de desistimiento), `privacidad.html` (responsable) | Sí, para vender | Sí | ¿A nombre de quién se venden las prendas mientras no estáis dados de alta? ¿Tenéis previsto daros de alta como autónomos o crear una sociedad? |
| NIF y dirección | Mismas páginas | Sí, para vender (la ley pide identificar al vendedor) | Sí | Cuando lo tengáis claro, ¿qué NIF y qué dirección deben aparecer? No se publicará nada hasta que lo confirméis. |
| Situación fiscal de las ventas | Términos (precios con IVA) | Sí | Sí | ¿Lo habéis consultado con una gestoría? La web dice «IVA incluido»; hay que confirmarlo. |

## Envíos y devoluciones

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Plazos de entrega España / UE / resto del mundo | `ayuda.html#envios`, `terminos.html#envios`, `data.js` (`shipping.zones[].days`) | Sí (es información obligatoria antes de comprar) | Sí | ¿Cuántos días laborables suele tardar un pedido a España, a la UE y fuera de la UE desde que pagan? |
| Canarias, Ceuta y Melilla | Mismas páginas; la bolsa muestra «A confirmar» con esos códigos postales | No, si se avisa de que se confirma por email | Sí | ¿Enviáis allí? ¿Mismo precio que España? Los paquetes pasan aduana (IGIC/IPSI): ¿quién lo paga? |
| Dirección de devoluciones | `ayuda.html#devoluciones`, `terminos.html#devoluciones` y formulario | Sí, para vender | Sí | ¿A qué dirección deben enviar las devoluciones? Puede ser un punto de recogida o un apartado, no hace falta un domicilio personal. |

## Catálogo y stock

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Precio definitivo de Brazil & England (ahora 45 €) | `data.js`, tienda, ficha, aviso «Ya en la tienda» | No | Sí | ¿Confirmáis 45 € para Brazil & England? |
| Toppings Sprite: unidades de S y XL | `data.js` (ahora «a consultar») | No | Sí | ¿Cuántas unidades reales quedan de S y de XL de Toppings Sprite? |
| Works On Zip Up: color de las 4 XL | `data.js` (XL «a consultar» en los dos colores) | No | Sí | Las 4 XL que quedan de la Works On Zip Up, ¿son brown u olive (o de los dos)? |
| Losing Interest | Está en la tienda como agotada, pero no en vuestra lista de drops | No | Sí | ¿Queréis que siga en la tienda como agotada? ¿Tiene drop propio o va dentro de otro? |
| Medidas de la guía de tallas | `data.js` (`sizeGuide`), ficha (botón «Guía de tallas»), `ayuda.html#tallas` | No | Sí | Para cada prenda y talla: largo total, ancho de pecho (axila a axila) y largo de manga, en cm, medidas en plano. |

## Fotos y vídeo

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Fotos de estudio o suelo (sin texto encima) de Works On Zip Up, Toppings, 50003, CD La Almozara y Brazil & England | Tienda y ficha (ahora con las mejores fotos que hay, marcadas `provisional`) | No | Sí | ¿Cuándo podéis tener las fotos de producto? Mismo fondo y encuadre para todas: delante, detrás y un detalle. |
| Vídeo de portada (el último de Instagram) | `assets/video/hero.mp4` y `hero-mobile.mp4` (ver comentario en `index.html`) | No | Sí | Pasadnos el archivo original del último vídeo (sin comprimir por Instagram) y, si lo hay, una versión vertical. |
| Vídeo del drop Brazil & England | `data.js` (`drops`, `video: null`) | No | Sí | ¿Hay vídeo de Brazil & England? |

## Drops

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Fecha, historia, inspiración y concepto de cada drop | `data.js` (`drops[]`, todo `null`); la web no pinta nada hasta que llegue | No | Sí | Para cada drop (50003, Toppings, CD La Almozara, Mascu, Egipto, Actuamos primero, Works On Zip Up, Brazil & England): mes y año, y dos o tres frases sobre de dónde sale. |

## Servicios externos

| Falta | Dónde | Bloquea | Seguimos | Pregunta al cliente |
|---|---|---|---|---|
| Pasarela de pago (Visa, Mastercard, Apple Pay, PayPal) | `js/checkout.js` (`provider: null`); la bolsa dice que no se cobra nada | Sí, para vender | Sí | ¿Qué usáis hoy para cobrar en la tienda actual (Shopify Payments, Stripe a través de Hostinger, PayPal directo…)? Hace falta una cuenta a nombre del titular. |
| Herramienta de newsletter | `data.js` (`newsletter.provider`); el formulario está oculto y se invita a seguir en Instagram | No | Sí | ¿Queréis lista de correo? Si sí, ¿con qué herramienta (Mailchimp, Brevo…) y quién la gestiona? |
| Reseñas | No hay sección de reseñas: no se publican reseñas inventadas | No | Sí | Si tenéis reseñas reales de clientes (con permiso para publicarlas), pasadlas. |
| Acceso a Hostinger y plan para la tienda actual | `docs/publicar-en-dominio.md` | Sí, para publicar | Sí | ¿Quién tiene acceso a Hostinger? ¿Qué hacemos con la tienda que hay ahora en nassville.store y con sus pedidos? **No se cambia nada sin vuestra autorización.** |
