"""Hash de contrasenas y emision de tokens de acceso.

Se mantiene separado de las rutas para que la logica de seguridad exista en un
unico lugar: cualquier endpoint que necesite autenticar usa estas funciones, en
lugar de reimplementarlas.
"""

from datetime import datetime, timedelta, timezone

import bcrypt
from jose import JWTError, jwt

from app.config import ACCESS_TOKEN_EXPIRE_MINUTES, ALGORITHM, SECRET_KEY

# bcrypt solo considera los primeros 72 bytes de la contrasena y descarta el
# resto en silencio. Se rechaza explicitamente lo que exceda ese limite para
# que dos contrasenas largas que comparten prefijo no resulten equivalentes.
LONGITUD_MAXIMA_CONTRASENA = 72


class ContrasenaDemasiadoLarga(ValueError):
    """La contrasena supera el limite que bcrypt puede procesar."""


def _codificar(contrasena: str) -> bytes:
    codificada = contrasena.encode("utf-8")
    if len(codificada) > LONGITUD_MAXIMA_CONTRASENA:
        raise ContrasenaDemasiadoLarga(
            f"La contrasena no puede superar los {LONGITUD_MAXIMA_CONTRASENA} bytes."
        )
    return codificada


def hashear_contrasena(contrasena: str) -> str:
    """Devuelve el hash bcrypt de una contrasena.

    bcrypt genera un salt aleatorio distinto en cada llamada y lo incluye en el
    resultado, por lo que dos usuarios con la misma contrasena obtienen hashes
    diferentes.
    """
    return bcrypt.hashpw(_codificar(contrasena), bcrypt.gensalt()).decode("utf-8")


def verificar_contrasena(contrasena: str, hash_almacenado: str) -> bool:
    """Indica si una contrasena corresponde al hash almacenado."""
    try:
        codificada = _codificar(contrasena)
    except ContrasenaDemasiadoLarga:
        return False

    try:
        return bcrypt.checkpw(codificada, hash_almacenado.encode("utf-8"))
    except ValueError:
        # El hash almacenado no tiene formato bcrypt. Ocurre con los usuarios
        # creados antes de esta migracion, cuando se usaba SHA-256.
        return False


def crear_token(datos: dict) -> str:
    """Firma un token de acceso con los datos indicados y su expiracion."""
    contenido = datos.copy()
    expiracion = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )
    contenido.update({"exp": expiracion})
    return jwt.encode(contenido, SECRET_KEY, algorithm=ALGORITHM)


def decodificar_token(token: str) -> dict | None:
    """Valida la firma y la expiracion de un token.

    Devuelve su contenido, o None si el token es invalido, fue alterado o ya
    expiro.
    """
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None
