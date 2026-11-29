#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
descargar_imagenes.py - Don Smash Burgers
=========================================
Descarga las imágenes remotas (Unsplash u otras URLs) del proyecto a la
carpeta /img, las convierte a WebP (máx. 1200 px de ancho, calidad 80) y
reescribe las rutas en index.html, js/*.js y css/*.css.

Uso (desde la carpeta del proyecto, en Windows):
    py -m pip install Pillow
    py descargar_imagenes.py

Opciones:
    --dry-run            Solo muestra qué haría, sin descargar ni modificar nada.
    --site-url URL       URL pública final (p. ej. https://usuario.github.io/repo/).
                         Hace absolutas las rutas de og:image, twitter:image y del
                         "image" de schema.org (las redes sociales lo necesitan).
    --max-width 1200     Ancho máximo en px (por defecto 1200).
    --quality 80         Calidad WebP 1-100 (por defecto 80).

Seguridad: antes de modificar nada guarda una copia de los archivos originales
en la carpeta _backup_original/. Si una imagen no se puede descargar, esa URL
se deja tal cual y se avisa al final. Se puede ejecutar varias veces sin riesgo.
"""

import argparse
import html
import io
import re
import shutil
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit(
        "Falta la librería Pillow. Instálala con:\n"
        "    py -m pip install Pillow\n"
        "y vuelve a ejecutar este script."
    )

ROOT = Path(__file__).resolve().parent
IMG_DIR = ROOT / "img"
BACKUP_DIR = ROOT / "_backup_original"
SKIP_DIRS = {"img", "_backup_original", "node_modules", ".git"}
TEXT_EXTS = {".html", ".htm", ".css", ".js"}

# URLs de Unsplash (con o sin extensión) y cualquier URL http(s) que termine en
# una extensión de imagen. El patrón se detiene en comillas, paréntesis,
# espacios, "<", ">" y "\".
UNSPLASH_RE = r"https?://(?:images|plus)\.unsplash\.com/[^\s\"'()<>\\]+"
GENERIC_RE = (
    r"https?://[^\s\"'()<>\\]+?\.(?:jpe?g|png|gif|webp|avif)(?:\?[^\s\"'()<>\\]*)?"
)
URL_RE = re.compile(f"{UNSPLASH_RE}|{GENERIC_RE}", re.IGNORECASE)


# --------------------------------------------------------------------------
# Utilidades
# --------------------------------------------------------------------------
def slugify(text, max_words=6):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    words = re.findall(r"[a-z0-9]+", text.lower())
    stop = {"de", "del", "la", "el", "los", "las", "con", "y", "en", "un", "una", "al", "por"}
    words = [w for w in words if w not in stop][:max_words]
    return "-".join(words)


def photo_key(url):
    """Clave para agrupar la misma foto aunque cambien w=, q=, etc."""
    clean = html.unescape(url)
    parsed = urlparse(clean)
    return f"{parsed.netloc}{parsed.path}".lower()


def find_text_files():
    files = []
    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in TEXT_EXTS:
            continue
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        files.append(path)
    return sorted(files)


def read_text(path):
    return path.read_text(encoding="utf-8")


def write_text(path, content):
    # newline="" evita que Windows convierta los saltos de línea al reescribir
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(content)


# --------------------------------------------------------------------------
# Descubrimiento de URLs y nombres descriptivos
# --------------------------------------------------------------------------
def suggest_name(path, text, match):
    """Devuelve (prioridad, nombre) para una aparición de URL. Menor = mejor."""
    start, end = match.start(), match.end()

    # products.js: usar el id del producto (último id: "..." antes de la URL)
    if path.suffix.lower() == ".js":
        ids = re.findall(r'\bid:\s*["\']([a-z0-9_-]+)["\']', text[:start], re.I)
        if ids:
            return 0, slugify(ids[-1], 8)

    # HTML: usar el alt de la misma etiqueta <img>
    if path.suffix.lower() in {".html", ".htm"}:
        tag_start = text.rfind("<", 0, start)
        tag_end = text.find(">", end)
        tag = text[tag_start : tag_end + 1] if tag_start != -1 and tag_end != -1 else ""
        alt = re.search(r'\balt="([^"]+)"', tag)
        if alt and tag.lower().startswith("<img"):
            prefix = ""
            context = text[max(0, tag_start - 400) : tag_start]
            if "gallery-item" in context:
                prefix = "galeria-"
            elif "about-media" in context:
                prefix = "nosotros-"
            elif "hero" in context:
                prefix = "hero-"
            return 1, prefix + slugify(html.unescape(alt.group(1)))
        if "og:image" in tag or "twitter:image" in tag:
            return 3, "og-image"

    return 4, ""


def discover(files):
    """Agrupa todas las URLs por foto. Devuelve dict clave -> info."""
    photos = {}
    for path in files:
        text = read_text(path)
        for m in URL_RE.finditer(text):
            url = m.group(0)
            key = photo_key(url)
            info = photos.setdefault(
                key, {"urls": set(), "name": ("", 99), "best_url": url, "best_w": 0}
            )
            info["urls"].add(url)
            prio, name = suggest_name(path, text, m)
            if name and prio < info["name"][1]:
                info["name"] = (name, prio)
            # Para descargar usamos la variante de mayor ancho pedido
            w = re.search(r"[?&]w=(\d+)", html.unescape(url))
            width = int(w.group(1)) if w else 0
            if width >= info["best_w"]:
                info["best_w"], info["best_url"] = width, url
    return photos


def assign_filenames(photos):
    used = set(p.stem for p in IMG_DIR.glob("*.webp")) if IMG_DIR.exists() else set()
    counter = 1
    for key in sorted(photos):
        base = photos[key]["name"][0] or f"imagen-{counter:02d}"
        counter += 1
        name, n = base, 2
        while name in used:
            name = f"{base}-{n}"
            n += 1
        used.add(name)
        photos[key]["file"] = f"{name}.webp"


# --------------------------------------------------------------------------
# Descarga y optimización
# --------------------------------------------------------------------------
def download_url_for(info, max_width):
    url = html.unescape(info["best_url"])
    parsed = urlparse(url)
    if parsed.netloc.lower().endswith("unsplash.com"):
        # Pedimos JPG a ancho máximo; Pillow lo convierte a WebP
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}?fm=jpg&q=90&fit=max&w={max_width}"
    return url


def fetch_bytes(url, retries=3, timeout=30):
    req = urllib.request.Request(
        url, headers={"User-Agent": "Mozilla/5.0 (descargar_imagenes.py)"}
    )
    last_error = None
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            time.sleep(1.5 * attempt)
    raise RuntimeError(str(last_error))


def to_webp(raw, dest, max_width, quality):
    img = Image.open(io.BytesIO(raw))
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGBA" if "A" in img.getbands() else "RGB")
    if img.width > max_width:
        new_h = round(img.height * max_width / img.width)
        img = img.resize((max_width, new_h), Image.LANCZOS)
    img.save(dest, "WEBP", quality=quality, method=6)
    return img.size


# --------------------------------------------------------------------------
# Reescritura de rutas
# --------------------------------------------------------------------------
def rewrite_files(files, mapping):
    """mapping: url original -> nombre de archivo webp. Devuelve archivos tocados."""
    changed = []
    # Primero las URLs más largas para no pisar prefijos
    urls_sorted = sorted(mapping, key=len, reverse=True)
    for path in files:
        text = read_text(path)
        new_text = text
        # Los .css resuelven rutas relativas desde su propia carpeta
        prefix = "../img/" if path.suffix.lower() == ".css" else "img/"
        for url in urls_sorted:
            new_text = new_text.replace(url, prefix + mapping[url])
        if new_text != text:
            write_text(path, new_text)
            changed.append(path)
    return changed


def apply_site_url(files, site_url):
    """Hace absolutas las rutas de og:image, twitter:image y schema.org (idempotente)."""
    for path in files:
        if path.suffix.lower() not in {".html", ".htm"}:
            continue
        text = read_text(path)
        new_text = make_absolute(text, site_url)
        if new_text != text:
            write_text(path, new_text)
            print("URL pública aplicada en", path.relative_to(ROOT))


def make_absolute(text, site_url):
    base = site_url.rstrip("/") + "/"
    # <meta property="og:image" content="img/x.webp"> y twitter:image
    def meta_fix(m):
        return m.group(1) + base + m.group(2)

    text = re.sub(
        r'((?:property="og:image"|name="twitter:image")\s+content=")(img/[^"]+)',
        meta_fix,
        text,
    )
    # schema.org: "image": "img/x.webp"
    text = re.sub(r'("image"\s*:\s*")(img/[^"]+)', meta_fix, text)
    return text


def relative_social_images(files):
    """Detecta og:image / twitter:image / schema image aún relativos."""
    found = []
    for path in files:
        if path.suffix.lower() not in {".html", ".htm"}:
            continue
        text = read_text(path)
        for m in re.finditer(
            r'(?:property="og:image"|name="twitter:image")\s+content="(img/[^"]+)"|"image"\s*:\s*"(img/[^"]+)"',
            text,
        ):
            found.append(m.group(1) or m.group(2))
    return found


# --------------------------------------------------------------------------
# Programa principal
# --------------------------------------------------------------------------
def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(errors="replace")
        except (AttributeError, ValueError):
            pass
    parser = argparse.ArgumentParser(description="Descarga y optimiza las imágenes del proyecto.")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--site-url", default="")
    parser.add_argument("--max-width", type=int, default=1200)
    parser.add_argument("--quality", type=int, default=80)
    args = parser.parse_args(argv)

    files = find_text_files()
    photos = discover(files)
    if not photos:
        print("No se encontraron URLs de imágenes remotas. Nada que hacer.")
        if args.site_url and not args.dry_run:
            apply_site_url(files, args.site_url)
        return 0

    assign_filenames(photos)
    print(f"Se encontraron {len(photos)} imágenes distintas en {len(files)} archivos.\n")

    if args.dry_run:
        for key in sorted(photos):
            print(f"  {photos[key]['file']:<48} <- {html.unescape(photos[key]['best_url'])[:90]}")
        print("\n(--dry-run: no se descargó ni se modificó nada)")
        return 0

    IMG_DIR.mkdir(exist_ok=True)
    mapping, failed = {}, []
    for i, key in enumerate(sorted(photos), 1):
        info = photos[key]
        dest = IMG_DIR / info["file"]
        label = f"[{i}/{len(photos)}] {info['file']}"
        try:
            if dest.exists():
                print(f"{label}  (ya existía, se reutiliza)")
            else:
                raw = fetch_bytes(download_url_for(info, args.max_width))
                width, height = to_webp(raw, dest, args.max_width, args.quality)
                print(f"{label}  {width}x{height}  {dest.stat().st_size // 1024} KB")
            for url in info["urls"]:
                mapping[url] = info["file"]
        except Exception as exc:  # noqa: BLE001 - queremos seguir con las demás
            failed.append((info["file"], html.unescape(info["best_url"]), str(exc)))
            print(f"{label}  ERROR: {exc}")

    if mapping:
        # Copia de seguridad de los archivos que se van a modificar
        BACKUP_DIR.mkdir(exist_ok=True)
        for path in files:
            target = BACKUP_DIR / path.relative_to(ROOT)
            if not target.exists():
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, target)
        changed = rewrite_files(files, mapping)
        print("\nArchivos actualizados:")
        for path in changed:
            print("  -", path.relative_to(ROOT))
        print(f"Copia de los originales en: {BACKUP_DIR.name}/")

    if failed:
        print("\nNo se pudieron descargar (sus URLs originales se dejaron intactas):")
        for name, url, err in failed:
            print(f"  - {name}: {url}\n    motivo: {err}")
        print("Revisa tu conexión y vuelve a ejecutar el script; solo reintentará las que faltan.")

    if args.site_url:
        apply_site_url(find_text_files(), args.site_url)
    relative = relative_social_images(find_text_files())
    if relative and not args.site_url:
        print(
            "\nAVISO: og:image / twitter:image / schema.org usan rutas relativas "
            f"({relative[0]}). Las redes sociales y Google necesitan la URL completa.\n"
            "Cuando sepas tu dirección pública, ejecuta de nuevo con:\n"
            "    py descargar_imagenes.py --site-url https://TU-USUARIO.github.io/TU-REPO/\n"
            "(o edita esas líneas a mano en index.html)."
        )
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
