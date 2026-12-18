# StreamPanel

Panel para administrar usuarios, cuentas (correos) y finanzas.

| Carpeta     | Tecnología                                            | Puerto local |
|-------------|-------------------------------------------------------|--------------|
| `frontend/` | Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui   | 3000         |
| `backend/`  | Elysia (Bun) · libSQL/SQLite · JWT · Swagger           | 4000         |

Es un monorepo de **pnpm**: un solo `pnpm install` en la raíz instala todo.

---

## 1. Requisitos (una sola vez)

- **Node.js 20+**
- **pnpm**: `npm install -g pnpm`
- **Bun** (para ejecutar el backend): `npm install -g bun`

## 2. Ejecutar en local

Todos los comandos se ejecutan **desde la carpeta raíz** (`Streaming/`).

```bash
pnpm install                         # instala frontend y backend
cp backend/.env.example backend/.env # (solo si no existe) y rellena las variables
pnpm dev                             # arranca backend + frontend a la vez
```

| Qué                    | URL                              |
|------------------------|----------------------------------|
| Página pública         | http://localhost:3000            |
| Login                  | http://localhost:3000/login      |
| Panel                  | http://localhost:3000/panel      |
| Swagger (API)          | http://localhost:4000/swagger    |

Comandos sueltos: `pnpm dev:backend`, `pnpm dev:frontend`, `pnpm build`, `pnpm typecheck`, `pnpm lint`.

> La base de datos local es el archivo `backend/local.db`; se crea sola al arrancar.
> Para empezar de cero, detén el backend y borra ese archivo.

El **superadministrador** se crea automáticamente la primera vez con `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD` de `backend/.env`.

## 3. Probar la API con Swagger

1. Abre http://localhost:4000/swagger
2. `POST /auth/login` → *Try it out* → envía `{ "identifier": "<tu correo>", "password": "<tu contraseña>" }`.
3. Copia el `token` de la respuesta, pulsa **Authorize** (arriba a la derecha) y pégalo.
4. Ya puedes probar todos los endpoints protegidos.

---

## 4. Roles y permisos

| Acción                                        | Superadmin | Administrador / Cliente |
|-----------------------------------------------|:----------:|:-----------------------:|
| General: estadísticas, buscador, tabla        | Todo       | Solo lo suyo            |
| General: finanzas                             | ✅         | ❌                      |
| Usuarios: crear, editar, eliminar             | Todos      | Solo los que creó       |
| Asignar rol, usuario y contraseña             | ✅         | ❌                      |
| Cuentas (asignar correos en bloque)           | ✅         | ❌                      |
| Asignar cuentas a sus usuarios (en el modal)  | Cualquiera | Solo las que le asignó el superadmin |
| Registro (crear acceso con contraseña)        | ✅         | ❌                      |

- Solo existe un superadmin (el de las variables de entorno).
- Una cuenta puede estar en varios usuarios, pero **no repetida en el mismo usuario**.
- Solo pueden iniciar sesión los usuarios creados en **Registro** (o a los que el superadmin les asigne contraseña).
- Se entra con **correo, nombre de usuario o teléfono**.

---

## 5. Desplegar en Vercel

Se crean **dos proyectos de Vercel desde el mismo repositorio**: uno para el backend y otro para el frontend.
El frontend reenvía `/api/*` al backend (ver `frontend/next.config.ts`), así que no hay problemas de CORS.

### 5.1 Base de datos (Turso, gratis)

Vercel no guarda archivos entre peticiones, así que en producción se usa una base libSQL en la nube:

1. Crea una cuenta en https://turso.tech y una base de datos.
2. Copia su **URL** (`libsql://…turso.io`) y genera un **token**.

### 5.2 Subir el código a GitHub

```bash
git init
git add .
git commit -m "Proyecto inicial"
git branch -M main
# crea un repositorio vacío en GitHub y luego:
git remote add origin https://github.com/<tu-usuario>/<repo>.git
git push -u origin main
```

> Los archivos `.env` y `local.db` están en `.gitignore`: **no se suben**.

### 5.3 Proyecto del backend

1. Vercel → **Add New → Project** → importa el repositorio.
2. **Root Directory**: `backend` (el framework se detecta como *Elysia*).
3. **Environment Variables**:

   | Variable              | Valor                                   |
   |-----------------------|-----------------------------------------|
   | `DATABASE_URL`        | `libsql://…turso.io`                    |
   | `DATABASE_AUTH_TOKEN` | token de Turso                          |
   | `JWT_SECRET`          | cadena larga y aleatoria                |
   | `SUPERADMIN_NAME`     | tu nombre                               |
   | `SUPERADMIN_EMAIL`    | tu correo de superadmin                 |
   | `SUPERADMIN_PASSWORD` | tu contraseña de superadmin             |
   | `CORS_ORIGIN`         | `*` (o la URL del frontend)             |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1` (para usar la versión de pnpm del proyecto) |

4. **Deploy**. Comprueba `https://<backend>.vercel.app/health` y `/swagger`.

### 5.4 Proyecto del frontend

1. **Add New → Project** → el mismo repositorio.
2. **Root Directory**: `frontend` (framework: *Next.js*).
3. **Environment Variables**:

   | Variable                       | Valor                                   |
   |--------------------------------|-----------------------------------------|
   | `BACKEND_URL`                  | `https://<backend>.vercel.app`          |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1`                                     |

4. **Deploy**. Si cambias `BACKEND_URL` después, vuelve a desplegar (se lee al compilar).

---

## 6. Estructura

```
backend/src
├── app.ts                 # arma la app: CORS, Swagger, errores y rutas
├── index.ts               # entrada para Vercel (export default app)
├── server.ts              # servidor local (pnpm dev)
├── config/env.ts          # variables de entorno
├── db/                    # cliente libSQL + creación de tablas y superadmin
├── plugins/auth.ts        # JWT + macro `auth` (protege rutas por rol)
├── modules/               # auth, users, accounts, stats, finances (rutas + servicios)
└── utils/                 # contraseñas, errores, correos, fechas

frontend/src
├── app/                   # páginas: / (precios), /login, /panel/*
├── components/ui/         # componentes de shadcn
├── components/panel/      # tabla, buscadores, modales, finanzas…
├── components/landing/    # header público
├── hooks/                 # useApi, useDebounce
├── lib/                   # cliente de la API, tipos, formatos, navegación
└── providers/             # sesión, confirmaciones, modal de usuario, sincronización
```

**Para añadir una sección al panel**: agrégala en `frontend/src/lib/navigation.ts` (con los roles que la ven) y crea su página en `frontend/src/app/panel/<nombre>/page.tsx`.

---

## 7. Rendimiento (preparado para miles de usuarios)

Medido con **6.000 usuarios, 3.000 cuentas y 30.000 asignaciones**, todas las consultas responden en **2–40 ms**.

Qué lo hace rápido:

- **Paginación en el servidor**: nunca se descargan todos los usuarios, solo la página visible.
- **Un viaje a la base por listado**: total y página van juntos (`db.batch`), y las cuentas o usuarios de cada fila llegan como JSON en la misma consulta. Es clave en Vercel + Turso, donde cada consulta es una petición de red.
- **Índices** para el orden por fecha, el filtro por creador, el login por teléfono y las relaciones cuenta↔usuario.
- **Búsquedas eficientes**: primero se filtra el conjunto pequeño (correos o usuarios) y luego se sigue por índice.
- **Caché de sesión** de 30 s en memoria: evita consultar al usuario en cada petición.
- **Frontend**: búsqueda con *debounce* (300 ms), conserva los datos anteriores mientras carga (sin parpadeos), ignora respuestas viejas y carga la librería de gráficas solo para el superadmin.

**Importante en producción:** crea la base de Turso en la **misma región** que las funciones de Vercel (por defecto Washington D.C., `iad1` / AWS `us-east-1`). Si están en continentes distintos, cada consulta suma 100 ms o más.
#   p a n e l - s t r e a m i n g - t e x  
 