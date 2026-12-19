# TuGestor de contraseñas

Gestor de contraseñas que funciona por completo en el navegador. Sin servidor, sin base de datos, sin cookies y sin dependencias: solo HTML, CSS y JavaScript.

- **Cifrado:** `AES-GCM-256`, con clave derivada por `PBKDF2-SHA256` (600,000 iteraciones).
- **Datos:** se guardan cifrados en el navegador de cada persona (`IndexedDB`). Nunca salen de ahí ni pasan por el hosting.
- **Sin Internet:** después de la primera visita abre sin conexión y se puede instalar como app.

## Úsalo ya

Abre **https://tugestor.vercel.app** en tu computadora o celular y crea tu cuenta. No hay que instalar nada.

- Cada persona ve solo sus cuentas. Se quedan en el navegador donde las creaste: nadie más las recibe, ni quien publicó la web.
- Si olvidas tu contraseña maestra, no se puede recuperar.
- Descarga tu copia de vez en cuando en **Ajustes → Respaldos**. Si borras los datos del navegador, es la única forma de recuperar tus cuentas.

## Tener tu propia copia

En GitHub toca **Fork** y publícalo en Vercel con los pasos de abajo. Abrir `index.html` con doble clic no funciona: necesita una dirección web.

## Subirlo a GitHub

La página de GitHub solo acepta 100 archivos por carga y este proyecto tiene más. Lo más fácil es **GitHub Desktop** (https://desktop.github.com):

1. **File → Add Local Repository** y elige esta carpeta. Si pregunta, toca **create a repository**.
2. Toca **Commit to main**.
3. Toca **Publish repository**. Puede ser privado.

## Publicarlo en Vercel

1. En https://vercel.com toca **Add New → Project** e importa el repositorio.
2. En **Framework Preset** deja **Other**. Los demás campos quedan como están.
3. Toca **Deploy**.

Cada cambio que subas a GitHub se publica solo. Las cabeceras de seguridad están en `vercel.json`.

## Si cambias algo a mano

Cambia también el texto de `CACHE_NAME` en `sw.js` (por ejemplo, agrégale un número). Así los navegadores saben que hay una versión nueva y se actualizan solos.

## Importante

- Las cuentas pertenecen a la dirección donde se crearon. Si cambias de dominio, cada persona debe descargar su copia en **Ajustes → Respaldos** y abrirla en la dirección nueva.
- Nunca subas archivos `.vault.json`: son copias de cuentas. El `.gitignore` ya los deja fuera.

Licencias de íconos y logotipos: `assets/iconos/LICENCIAS.md`.
