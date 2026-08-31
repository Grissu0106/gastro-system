from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Integer, String
from sqlalchemy.sql import func

from app.database.database import Base


class RolUsuario(str, Enum):
    """Roles que puede tener una cuenta.

    Se define como enumeracion para que un valor no contemplado sea rechazado
    en la validacion. Antes el rol era texto libre: un valor mal escrito se
    guardaba sin error y producia una cuenta cuyo rol no coincidia con ninguna
    comprobacion posterior.

    Hereda de str para poder compararse directamente con las cadenas que llegan
    de la base de datos y de los tokens.
    """

    ADMIN = "admin"
    PROPIETARIO = "propietario"
    EMPLEADO = "empleado"


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    contrasena = Column(String(255), nullable=False)
    rol = Column(String(20), nullable=False)
    activo = Column(Boolean, default=True, nullable=False)
    fecha_registro = Column(DateTime(timezone=True), server_default=func.now())
