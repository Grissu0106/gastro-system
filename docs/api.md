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

Registro público. Crea una cuenta con rol `propietario`.

**Cuerpo de la petición**

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | string | Sí | Nombre completo, 1 a 100 caracteres |
| `email` | string | Sí | Email válido y único en el sistema |
| `contrasena` | string | Sí | Entre 8 y 72 caracteres. Se almacena hasheada con bcrypt |

```json
{
  "nombre": "María Quispe",
  "email": "maria@ejemplo.com",
  "contrasena": "mi_contrasena_segura"
}
```

> **El rol no se acepta en este endpoint.** No forma parte del contrato, de modo
> que enviarlo no tiene ningún efecto: el servidor asigna siempre `propietario`.
> Para crear cuentas con otro rol existe [`POST /auth/usuarios`](#post-authusuarios),
> que exige sesión de administrador. El motivo está en el ADR-004.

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
| `422` | Falta un campo obligatorio, el email tiene formato inválido o la contraseña no cumple la longitud requerida |

---

### `POST /auth/usuarios`

Crea una cuenta indicando su rol. **Requiere sesión de administrador.**

**Cabecera obligatoria**

```
Authorization: Bearer <token de un usuario con rol admin>
```

**Cuerpo de la petición**

Los mismos campos que el registro público, más el rol:

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `nombre` | string | Sí | Nombre completo, 1 a 100 caracteres |
| `email` | string | Sí | Email válido y único en el sistema |
| `contrasena` | string | Sí | Entre 8 y 72 caracteres |
| `rol` | string | Sí | Exactamente `admin`, `propietario` o `empleado` |

```json
{
  "nombre": "Carlos Mamani",
  "email": "carlos@ejemplo.com",
  "contrasena": "otra_contrasena_segura",
  "rol": "empleado"
}
```

**Respuesta `200 OK`** — igual que la del registro.

**Errores**

| Código | Causa |
|---|---|
| `400` | El email ya está registrado |
| `401` | Falta el token, es inválido o expiró |
| `403` | El usuario autenticado no es administrador |
| `422` | El rol no es uno de los tres valores válidos |

> El rol distingue mayúsculas: `"ADMIN"` se rechaza con `422`. Es deliberado —
> aceptar variantes permitiría que un valor mal escrito se guardara como un rol
> que después no coincide con ninguna comprobación.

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
| `403` | La cuenta existe y la contraseña es correcta, pero está desactivada |
| `422` | Falta un campo obligatorio o el email tiene formato inválido |

> La respuesta `401` es deliberadamente ambigua: no distingue entre "el email no
> existe" y "la contraseña es incorrecta". Diferenciarlas permitiría a un
> atacante averiguar qué emails están registrados en el sistema.

> Las cuentas creadas antes de la migración a bcrypt tienen un hash que ya no es
> válido y reciben `401`. Deben registrarse de nuevo. Ver ADR-003.

---

### `GET /auth/yo`

Devuelve los datos del usuario correspondiente al token. **Requiere token.**

El frontend lo usa al recargar la página para comprobar si la sesión guardada
sigue siendo válida.

**Cabecera obligatoria**

```
Authorization: Bearer <token>
```

**Respuesta `200 OK`**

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
| `401` | Falta el token, es inválido, fue alterado o expiró |
| `403` | La cuenta fue desactivada después de emitir el token |

> Los datos se consultan en la base de datos, no se leen del token. Un token
> sigue siendo válido hasta que expira, y en ese plazo la cuenta pudo
> desactivarse o cambiar de rol.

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

## Ventas

Prefijo: `/ventas`. **Todos los endpoints requieren token.**

### `POST /ventas`

Registra una venta a nombre del usuario autenticado.

**Cuerpo de la petición**

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `producto` | string | Sí | Nombre del producto, 1 a 100 caracteres |
| `cantidad` | entero | Sí | Mayor que cero |
| `precio_unitario` | decimal | Sí | Mayor que cero, dos decimales |

```json
{
  "producto": "Silpancho",
  "cantidad": 3,
  "precio_unitario": 35.50
}
```

**Respuesta `200 OK`**

```json
{
  "id": 1,
  "producto": "Silpancho",
  "cantidad": 3,
  "precio_unitario": 35.50,
  "total": 106.50,
  "fecha": "2026-08-31T01:55:12.482913Z",
  "usuario_id": 2
}
```

> **El total y el `usuario_id` no se aceptan del cliente.** El total lo calcula
> el servidor multiplicando cantidad por precio, y el usuario se toma del token.
> Enviarlos en el cuerpo no tiene ningún efecto: aceptarlos permitiría registrar
> una venta de tres unidades a 35,50 con un total de 0,01, o atribuírsela a otra
> persona.

**Errores**

| Código | Causa |
|---|---|
| `401` | Falta el token, es inválido o expiró |
| `422` | Producto vacío, cantidad menor o igual a cero, o precio no positivo |

---

### `GET /ventas`

Devuelve las ventas de la más reciente a la más antigua.

**Parámetros de consulta**

| Parámetro | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `limite` | entero | 50 | Entre 1 y 200 |

**Respuesta `200 OK`** — lista de ventas con el mismo formato que el registro.

---

### `GET /ventas/resumen`

Cifras agregadas que alimentan la tarjeta de ventas del panel.

**Respuesta `200 OK`**

```json
{
  "cantidad_ventas": 12,
  "total_vendido": 1420.50
}
```

---

## Endpoints previstos

Estos endpoints aún no están implementados. Se documentan aquí para fijar el
contrato antes de construirlos.

| Método | Ruta | Descripción | Fase |
|---|---|---|---|
| `GET` | `/inventario` | Consultar inventario | 2 |
| `POST` | `/recetas` | Cargar receta en lenguaje natural | 3 |
| `GET` | `/predicciones/demanda` | Proyección de demanda | 4 |
| `GET` | `/alertas` | Anomalías detectadas y recomendaciones | 5 |
