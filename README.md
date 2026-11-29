# Don Smash Burgers

Web de una hamburguesería (Miami, FL) hecha con **HTML, CSS y JavaScript puro**, sin dependencias ni build.
Incluye menú filtrable, carrito con envío gratis desde $25.00 y envío del pedido por **WhatsApp**.

```
index.html          Página (textos, SEO, schema.org)
css/styles.css      Estilos
js/app.js           Lógica + CONFIG (WhatsApp, moneda, envío)
js/products.js      Menú y precios
descargar_imagenes.py   (opcional) Baja las fotos a /img en WebP
```

Para verla en local basta con abrir `index.html` en el navegador.

## Editar el menú y los precios

Abre `js/products.js`. Cada producto es un bloque con `id`, `category`, `name`, `description`, `price`, `badges`, `image` y `alt`:

- **Cambiar un precio:** edita `price` (número con punto decimal, p. ej. `8.5`).
- **Agregar un producto:** copia un bloque, cambia el `id` (único, sin espacios) y el resto de campos.
- **Categorías válidas:** `Hamburguesas`, `Combos`, `Acompañantes`, `Bebidas`, `Postres`.
- Si cambias el precio del Combo Dúo, recuerda que el texto "15% OFF" está en `description` y en la sección Promos de `index.html`.

El envío gratis y el costo de envío se ajustan en `CONFIG` (`freeDeliveryThreshold` y `deliveryFee`, en `js/app.js`).

## Cambiar el número de WhatsApp y la dirección

**WhatsApp:** en `js/app.js`, dentro de `CONFIG`:

```js
whatsappNumber: "13055550198",       // formato internacional, sin +, espacios ni guiones
whatsappDisplay: "+1 305 555 0198",  // cómo se muestra en la página
```

Todos los botones y enlaces de WhatsApp se actualizan solos. Además, el teléfono aparece escrito en `index.html` en el bloque `schema.org` (`"telephone"`).

**Dirección:** está escrita directamente en `index.html` en varios sitios (descripción, portada, FAQ, contacto, pie de página, título del mapa y bloque `schema.org`). Usa "Buscar en todos los archivos" del editor (Ctrl+Mayús+F) con `245 SW 8th` y reemplázala en cada aparición. Para mover el mapa, cambia `ll=LATITUD,LONGITUD` en el `src` del `<iframe>` y las coordenadas `geo` del `schema.org`.

## Imágenes locales (opcional pero recomendado)

Las fotos se cargan desde Unsplash. Para tenerlas en tu propio proyecto (más rápido y sin depender de terceros):

```
py -m pip install Pillow
py descargar_imagenes.py
```

Descarga todo a `/img` en WebP (máx. 1200 px) y reescribe las rutas. Guarda una copia de los archivos originales en `_backup_original/` (puedes borrarla después).
Cuando sepas tu URL pública, ejecútalo otra vez con `--site-url https://TU-USUARIO.github.io/TU-REPO/` para que las imágenes de compartir en redes (`og:image`) usen la dirección completa.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube **el contenido de esta carpeta** (que `index.html` quede en la raíz del repo).
2. En el repo: **Settings → Pages**.
3. En *Build and deployment* elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`. Guarda.
4. En 1-2 minutos la web estará en `https://TU-USUARIO.github.io/TU-REPO/`.
5. Cada vez que hagas `git push`, se actualiza sola.
