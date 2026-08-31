# Referencia de la API

URL base en desarrollo: `http://localhost:8000`

FastAPI genera documentación interactiva automáticamente. Con el backend
corriendo, está disponible en:

- **Swagger UI** — `http://localhost:8000/docs`
- **ReDoc** — `http://localhost:8000/redoc`

Este documento describe el contrato de cada endpoint para poder consultarlo sin
levantar el servidor.

---

## Convenciones

- Todas las peticiones y respuestas usan `application/json`.
- Los campos están en español, igual que los modelos de la base de datos.
- Los errores siguen el formato estándar de FastAPI:

```json
{
  "detail": "Descripción del error"
}
```

---

## Estado del servicio

### `GET /`

Verifica que la API está en funcionamiento. No requiere autenticación.

**Respuesta `200 OK`**

```json
{
  "message": "Sistema Gastronómico API funcionando",
  "version": "1.0.0",
  "status": "ok"
}
```

---

## Autenticación

Prefijo: `/auth`

### `POST /auth/registro`

Crea una cuenta de usuario.

**Cuerpo de la petición**

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | string | Sí | Nombre completo del usuario |
| `email` | string | Sí | Email válido y único en el sistema |
| `contrasena` | string | Sí | Contraseña en texto plano (se almacena hasheada) |
| `rol` | string | Sí | `admin`, `propietario` o `empleado` |

```json
{
  "nombre": "María Quispe",
  "email": "maria@ejemplo.com",
  "contrasena": "mi_contrasena_segura",
  "rol": "propietario"
}
```

**Respuesta `200 OK`**

La contraseña nunca se devuelve.

```json
{
  "id": 1,
  "nombre": "María Quispe",
  "email": "maria@ejemplo.com",
  "rol": "propietario",
  "activo": true,
  "fecha_registro": "2026-08-30T14:32:10.123456Z"
}
```

**Errores**

| Código | Causa |
|---|---|
| `400` | El email ya está registrado |
| `422` | Falta un campo obligatorio o el email tiene formato inválido |

---

### `POST /auth/login`

Autentica al usuario y devuelve un token de acceso.

**Cuerpo de la petición**

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `email` | string | Sí | Email de la cuenta |
| `contrasena` | string | Sí | Contraseña en texto plano |

```json
{
  "email": "maria@ejemplo.com",
  "contrasena": "mi_contrasena_segura"
}
```

**Respuesta `200 OK`**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "usuario": {
    "id": 1,
    "nombre": "María Quispe",
    "email": "maria@ejemplo.com",
    "rol": "propietario",
    "activo": true,
    "fecha_registro": "2026-08-30T14:32:10.123456Z"
  }
}
```

**Errores**

| Código | Causa |
|---|---|
| `401` | Email inexistente o contraseña incorrecta |
| `422` | Falta un campo obligatorio o el email tiene formato inválido |

> La respuesta `401` es deliberadamente ambigua: no distingue entre "el email no
> existe" y "la contraseña es incorrecta". Diferenciarlas permitiría a un
> atacante averiguar qué emails están registrados en el sistema.

---

## Uso del token

El token devuelto por `/auth/login` debe enviarse en la cabecera
`Authorization` de las peticiones a endpoints protegidos:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Contenido del token**

| Campo | Descripción |
|---|---|
| `sub` | Email del usuario |
| `rol` | Rol asignado |
| `exp` | Fecha de expiración |

El token es válido durante **24 horas**. Pasado ese plazo, el usuario debe
volver a autenticarse.

> El payload de un JWT está firmado, no cifrado: cualquiera que tenga el token
> puede leer su contenido. Por eso no debe incluir información sensible. La
> firma solo garantiza que el contenido no fue alterado.

---

## Endpoints previstos

Estos endpoints aún no están implementados. Se documentan aquí para fijar el
contrato antes de construirlos.

| Método | Ruta | Descripción | Fase |
|---|---|---|---|
| `GET` | `/auth/yo` | Datos del usuario autenticado | 1 |
| `POST` | `/ventas` | Registrar una venta | 2 |
| `GET` | `/ventas` | Listar ventas | 2 |
| `GET` | `/inventario` | Consultar inventario | 2 |
| `POST` | `/recetas` | Cargar receta en lenguaje natural | 3 |
| `GET` | `/predicciones/demanda` | Proyección de demanda | 4 |
| `GET` | `/alertas` | Anomalías detectadas y recomendaciones | 5 |
