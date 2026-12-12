# Villarreal CF · app con datos en vivo

Contenido:
- `index.html`: la página (4 pestañas, mismo diseño). Si la API no responde, muestra los datos de ejemplo del 10 de diciembre.
- `api/data.js`: función que pide los datos a API-Football y los devuelve simplificados.
- `package.json`: lo mínimo para que Vercel lo detecte.

## Puesta en marcha (unos 10 minutos)

1. **Clave de la API.** Regístrate en https://dashboard.api-football.com (plan gratuito, sin tarjeta). Copia tu clave en *Account → My Access*.
2. **Sube la carpeta a GitHub.** Crea un repositorio nuevo y sube estos archivos tal cual (`index.html` y `package.json` en la raíz, `data.js` dentro de `api/`).
3. **Despliega en Vercel.** En https://vercel.com crea una cuenta gratuita, pulsa *Add New → Project* e importa el repositorio. No hace falta cambiar ningún ajuste de compilación.
4. **Añade la clave.** En el proyecto, *Settings → Environment Variables*: nombre `API_FOOTBALL_KEY`, valor tu clave. Vuelve a desplegar (*Deployments → Redeploy*).
5. **Comprueba.** Abre `https://TU-PROYECTO.vercel.app/api/data`: debe salir un JSON con partidos y clasificaciones. Luego abre la raíz de la web: en la cabecera pondrá "Actualizado ...".

## Cómo se actualiza

- Cada visita lee `/api/data`, que se guarda en caché 2 horas. Son 4 peticiones por actualización, como máximo 48 al día, dentro del límite gratuito de 100.
- Para refrescar más a menudo, baja `s-maxage=7200` en `api/data.js`, pero vigila el límite diario.
- Al cambiar de temporada, define la variable `SEASON` (por ejemplo `2027`).

## Si algo sale mal

- `/api/data` devuelve `{"error": ...}`: el mensaje dice el motivo. Casos típicos: clave mal copiada, o el plan gratuito no da acceso a la temporada pedida. Compruébalo en la documentación de API-Football y, si hace falta, usa un plan de pago.
- Salen listas vacías: revisa los identificadores de `api/data.js` (Villarreal 533, LaLiga 140, Champions 2, Copa del Rey 143) con los endpoints `/teams` y `/leagues` de la API.
- Un equipo sale con nombre en inglés: añádelo al diccionario `TR` de `index.html`.
- No metas nunca la clave dentro de `index.html`: cualquiera podría verla.
