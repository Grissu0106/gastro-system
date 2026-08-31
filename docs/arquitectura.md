# Arquitectura del sistema

Este documento describe cómo está organizado el sistema, qué responsabilidad
tiene cada capa y cómo fluye la información entre ellas.

---

## Visión general

El sistema sigue una arquitectura **cliente–servidor** con tres piezas
independientes que se comunican por HTTP.

```
┌─────────────────┐        HTTP / JSON        ┌─────────────────┐
│    Frontend     │ ────────────────────────▶ │     Backend     │
│  React 19 + TS  │ ◀──────────────────────── │     FastAPI     │
│  localhost:3000 │                           │  localhost:8000 │
└─────────────────┘                           └────────┬────────┘
                                                       │ SQLAlchemy
                                                       ▼
                                              ┌─────────────────┐
                                              │   PostgreSQL    │
                                              │    gastro_db    │
                                              └─────────────────┘
```

Cada pieza puede desarrollarse, ejecutarse y desplegarse por separado. El
frontend no conoce la base de datos: todo acceso a datos pasa por la API.

---

## Capas del backend

El backend está organizado en cuatro capas. Una petición las atraviesa en
orden, y cada una tiene una única responsabilidad.

```
Petición HTTP
     │
     ▼
┌──────────────┐   routes/     Recibe la petición, valida permisos,
│    Rutas     │               orquesta y devuelve la respuesta.
└──────┬───────┘
       ▼
┌──────────────┐   schemas/    Valida y tipa lo que entra y lo que sale.
│   Schemas    │               No toca la base de datos.
└──────┬───────┘
       ▼
┌──────────────┐   models/     Define las tablas y sus relaciones.
│   Modelos    │
└──────┬───────┘
       ▼
┌──────────────┐   database/   Gestiona el motor de conexión y las
│  Base datos  │               sesiones por petición.
└──────────────┘
```

### `database/` — Conexión

`database.py` crea el *engine* de SQLAlchemy leyendo `DATABASE_URL` desde el
archivo `.env`, y expone tres elementos:

- `engine` — el motor de conexión a PostgreSQL.
- `Base` — la clase de la que heredan todos los modelos.
- `get_db()` — dependencia de FastAPI que abre una sesión por petición y la
  cierra al terminar, incluso si ocurre un error.

Que cada petición tenga su propia sesión evita que dos usuarios simultáneos
compartan estado de transacción.

### `models/` — Tablas

Cada clase que hereda de `Base` corresponde a una tabla de PostgreSQL. Definen
las columnas, sus tipos y sus restricciones.

Modelo actual:

| Modelo | Tabla | Descripción |
|---|---|---|
| `Usuario` | `usuarios` | Cuentas del sistema con su rol asignado |

### `schemas/` — Validación

Los schemas son modelos de **Pydantic** y cumplen dos funciones:

1. **Validar la entrada.** Si el cliente envía un email mal formado o le falta
   un campo obligatorio, FastAPI responde `422` antes de que el código de la
   ruta se ejecute.
2. **Filtrar la salida.** El `response_model` de cada endpoint determina qué
   campos se devuelven. Es lo que impide que el hash de la contraseña salga en
   una respuesta, aunque el modelo lo tenga.

La separación entre modelos y schemas es deliberada: lo que se guarda en la
base de datos no es lo mismo que lo que se acepta del cliente ni lo que se le
devuelve.

### `routes/` — Endpoints

Cada archivo agrupa endpoints relacionados mediante un `APIRouter` con su
propio prefijo, y se registra en `main.py`.

| Router | Prefijo | Responsabilidad |
|---|---|---|
| `auth` | `/auth` | Registro, login y emisión de tokens |

---

## Flujo de una petición

Ejemplo con el login:

1. El frontend envía `POST /auth/login` con email y contraseña en el cuerpo.
2. FastAPI valida el cuerpo contra el schema `Login`. Si no encaja, responde
   `422` y termina.
3. Se inyecta una sesión de base de datos mediante `Depends(get_db)`.
4. La ruta busca el usuario por email usando el modelo `Usuario`.
5. Se compara la contraseña recibida contra el hash almacenado.
6. Si coincide, se firma un JWT con el email y el rol del usuario.
7. La respuesta se filtra con el `response_model` `Token` y se envía.
8. La sesión de base de datos se cierra automáticamente.

---

## Autenticación y roles

La autenticación usa **JSON Web Tokens**. Tras un login correcto, el backend
firma un token que contiene el email (`sub`), el rol (`rol`) y una fecha de
expiración (`exp`).

El frontend guarda ese token y lo envía en la cabecera `Authorization` de cada
petición posterior, con el formato `Bearer <token>`.

El sistema define tres roles:

| Rol | Alcance previsto |
|---|---|
| `admin` | Administración de la plataforma |
| `propietario` | Control total sobre su propio negocio |
| `empleado` | Operación diaria: registro de ventas y consulta de inventario |

---

## Creación del esquema de base de datos

Actualmente las tablas se crean con `Base.metadata.create_all(bind=engine)` en
`main.py`, que las genera al arrancar si no existen.

Esta estrategia tiene un límite conocido: **no aplica cambios sobre tablas ya
existentes.** Si se agrega una columna a un modelo, `create_all` no la crea en
una tabla que ya está en la base de datos.

La migración a **Alembic** está pendiente y documentada en
[decisiones.md](decisiones.md).

---

## Evolución prevista

Los módulos de inteligencia se apoyarán en los datos que genere la capa
operativa, por lo que su desarrollo depende de que exista histórico suficiente.

```
Fase 1  Autenticación y roles                        ← actual
Fase 2  Capa operativa: ventas, inventario, recetas
Fase 3  Procesamiento de lenguaje natural (spaCy)
Fase 4  Predicción de demanda (scikit-learn)
Fase 5  Detección de anomalías y recomendaciones
```
