# Sistema Inteligente de Gestión y Resiliencia para Emprendimientos Gastronómicos

Plataforma web para la gestión de pequeños emprendimientos gastronómicos de
Cochabamba, Bolivia. Sustituye el registro manual en cuaderno y la coordinación
por WhatsApp con un sistema que registra la operación del negocio y, sobre esos
datos, genera predicciones y alertas.

**Proyecto Integrador — UNIFRANZ 2026**
Autora: Grisly Sharon Lizarazu Nina

---

## Descripción

El sistema se organiza en dos capas:

**Capa operativa.** Un punto de venta adaptado al contexto boliviano: registro
de ventas, control de inventario y gestión de pedidos.

**Capa inteligente.** Tres módulos que se apoyan en los datos generados por la
capa operativa:

| Módulo | Función | Tecnología |
|---|---|---|
| Procesamiento de lenguaje natural | Carga de recetas escritas en lenguaje cotidiano | spaCy |
| Predicción de demanda | Proyección de ventas a partir del histórico del negocio | scikit-learn |
| Detección de anomalías | Identificación de patrones atípicos en ventas y recomendaciones | scikit-learn |

El sistema aplica también al **Bolivian Culinary Center de UNIFRANZ**, como
institución con gestión real de insumos.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Backend | FastAPI (Python 3.12) |
| Base de datos | PostgreSQL 15+ |
| ORM | SQLAlchemy 2.0 |
| Autenticación | JWT (python-jose) + bcrypt |
| IA / ML | spaCy + scikit-learn *(fases posteriores)* |

---

## Estado actual

| Componente | Estado |
|---|---|
| Estructura del proyecto | Completo |
| Conexión a PostgreSQL | Completo |
| Registro de usuarios (`POST /auth/registro`) | Completo |
| Login con emisión de JWT (`POST /auth/login`) | Completo |
| Roles (admin, propietario, empleado) | Completo |
| Verificación de token y endpoints protegidos | Completo |
| Login en el frontend | En desarrollo |
| Dashboard | En desarrollo |
| Registro de ventas | En desarrollo |
| Inventario | Pendiente |
| Módulos de IA | Pendiente |

---

## Estructura del proyecto

```
gastro-system/
├── backend/
│   ├── app/
│   │   ├── database/        # Conexión a PostgreSQL y sesiones
│   │   ├── models/          # Modelos SQLAlchemy (tablas)
│   │   ├── schemas/         # Modelos Pydantic (validación entrada/salida)
│   │   ├── routes/          # Endpoints de la API
│   │   └── main.py          # Punto de entrada de FastAPI
│   ├── .env.example         # Plantilla de variables de entorno
│   └── requirements.txt     # Dependencias de Python
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
├── docs/                    # Documentación técnica
└── README.md
```

---

## Requisitos previos

- **Python 3.12** o superior
- **Node.js 18** o superior
- **PostgreSQL 15** o superior, o bien **Docker** (ver paso 2 de la instalación)

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/Grissu0106/gastro-system.git
cd gastro-system
```

### 2. Levantar la base de datos

Hay dos formas. La primera es la recomendada porque no requiere instalar nada
más y produce el mismo resultado en cualquier equipo.

**Opción A — Con Docker (recomendada)**

Desde `backend/`, tras haber creado el archivo `.env` (paso 3):

```bash
docker compose up -d
```

Esto levanta PostgreSQL 17 en el puerto **5433** del equipo, crea la base
`gastro_db` y conserva los datos en un volumen. Se usa el 5433 y no el 5432
porque ese último suele estar ocupado por otra instalación de PostgreSQL.

Comandos útiles:

```bash
docker compose ps        # ver si está corriendo
docker compose logs -f   # ver los registros
docker compose down      # detener, conservando los datos
docker compose down -v   # detener y BORRAR los datos
```

**Opción B — Con una instalación nativa de PostgreSQL**

Desde `psql` o pgAdmin:

```sql
CREATE DATABASE gastro_db;
```

En este caso no hace falta el archivo `docker-compose.yml`; solo hay que
ajustar `DATABASE_URL` en el `.env` con el puerto y las credenciales
correspondientes.

### 3. Configurar el backend

```bash
cd backend
python -m venv venv
```

Activar el entorno virtual:

```bash
# Windows (PowerShell)
venv\Scripts\Activate.ps1

# Linux / macOS
source venv/bin/activate
```

Instalar dependencias:

```bash
pip install -r requirements.txt
```

Crear el archivo de configuración a partir de la plantilla:

```bash
# Windows
copy .env.example .env

# Linux / macOS
cp .env.example .env
```

Editar `.env` con los datos reales de la base de datos. Para generar una clave
segura para los tokens:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### 4. Configurar el frontend

```bash
cd ../frontend
npm install
```

---

## Usuarios de prueba

Las cuentas creadas antes de la migración a bcrypt ya no pueden iniciar sesión.
Para dejar la base en un estado conocido, desde `backend/` y con el entorno
virtual activado:

```bash
python -m scripts.crear_usuarios_prueba --reiniciar
```

Crea una cuenta por cada rol y muestra las credenciales al terminar. Sin
`--reiniciar` solo agrega las que falten, sin borrar nada.

> El script solo se ejecuta si `DATABASE_URL` apunta a `localhost`.

---

## Ejecución

El sistema requiere **dos terminales** corriendo en paralelo.

**Terminal 1 — Backend** (desde `backend/`, con el entorno virtual activado):

```bash
uvicorn app.main:app --reload
```

Disponible en `http://localhost:8000`
Documentación interactiva de la API en `http://localhost:8000/docs`

**Terminal 2 — Frontend** (desde `frontend/`):

```bash
npm run dev
```

Disponible en `http://localhost:3000`

---

## Variables de entorno

Se configuran en `backend/.env`. La plantilla está en `backend/.env.example`.

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Cadena de conexión a PostgreSQL |
| `SECRET_KEY` | Clave para firmar los tokens JWT |
| `ALGORITHM` | Algoritmo de firma (por defecto `HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Vigencia del token en minutos |
| `ORIGENES_PERMITIDOS` | Orígenes autorizados a consumir la API, separados por comas |

> **El archivo `.env` nunca debe subirse al repositorio.** Contiene credenciales
> reales y está excluido mediante `.gitignore`.

`DATABASE_URL` y `SECRET_KEY` son obligatorias. Si falta alguna, el backend no
arranca y muestra cuál falta: es preferible a arrancar con una configuración
incompleta y fallar más tarde por una causa que no lo parece.

---

## Documentación

| Documento | Contenido |
|---|---|
| [docs/arquitectura.md](docs/arquitectura.md) | Estructura del sistema y responsabilidad de cada capa |
| [docs/api.md](docs/api.md) | Referencia de los endpoints de la API |
| [docs/decisiones.md](docs/decisiones.md) | Registro de decisiones técnicas y su justificación |
| [docs/contribuir.md](docs/contribuir.md) | Flujo de trabajo con git y convención de commits |

---

## Licencia

Proyecto académico desarrollado en el marco del Proyecto Integrador de
UNIFRANZ, 2026.
