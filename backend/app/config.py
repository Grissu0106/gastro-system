"""Configuracion central de la aplicacion.

Todas las variables de entorno se leen unicamente desde este modulo. El resto
del codigo importa los valores desde aqui, en lugar de llamar a os.getenv por
su cuenta.

Esto evita dos problemas concretos:

1. Que la misma variable se lea con nombres o valores por defecto distintos en
   archivos diferentes.
2. Que la aplicacion arranque con una configuracion incompleta y falle mas
   tarde, en un punto que no tiene relacion aparente con la causa.
"""

import os

from dotenv import load_dotenv

# Directorio backend/, que es donde vive el archivo .env.
DIRECTORIO_BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

load_dotenv(os.path.join(DIRECTORIO_BASE, ".env"))


class ConfiguracionInvalida(RuntimeError):
    """Falta una variable de entorno obligatoria o tiene un valor invalido."""


def _obligatoria(nombre: str) -> str:
    """Devuelve una variable de entorno o detiene el arranque si no existe.

    No se definen valores por defecto para las variables sensibles. Una clave
    de firma con valor por defecto es peor que la ausencia de clave: la
    aplicacion arranca sin avisar y los tokens quedan firmados con un secreto
    que es publico.
    """
    valor = os.getenv(nombre)
    if not valor:
        raise ConfiguracionInvalida(
            f"Falta la variable de entorno obligatoria '{nombre}'. "
            f"Copie backend/.env.example como backend/.env y complete sus valores."
        )
    return valor


def _entera(nombre: str, por_defecto: int) -> int:
    valor = os.getenv(nombre)
    if not valor:
        return por_defecto
    try:
        return int(valor)
    except ValueError as error:
        raise ConfiguracionInvalida(
            f"La variable de entorno '{nombre}' debe ser un numero entero, "
            f"pero vale '{valor}'."
        ) from error


# --- Base de datos ---
DATABASE_URL = _obligatoria("DATABASE_URL")

# --- Autenticacion ---
SECRET_KEY = _obligatoria("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = _entera("ACCESS_TOKEN_EXPIRE_MINUTES", 1440)

# --- Frontend autorizado (CORS) ---
ORIGENES_PERMITIDOS = [
    origen.strip()
    for origen in os.getenv("ORIGENES_PERMITIDOS", "http://localhost:3000").split(",")
    if origen.strip()
]
