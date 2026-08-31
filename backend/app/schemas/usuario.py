from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.usuario import RolUsuario
from app.seguridad import LONGITUD_MAXIMA_CONTRASENA


class UsuarioBase(BaseModel):
    nombre: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=100)
    rol: RolUsuario


class UsuarioCrear(BaseModel):
    """Datos aceptados en el registro publico.

    No incluye el campo 'rol' de forma deliberada: el rol lo determina el
    servidor, no el cliente. Ver app/routes/auth.py y el ADR-004.
    """

    nombre: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=100)
    contrasena: str = Field(min_length=8, max_length=LONGITUD_MAXIMA_CONTRASENA)


class UsuarioCrearComoAdmin(UsuarioCrear):
    """Datos aceptados al crear una cuenta desde una sesion de administrador.

    Aqui el rol si se acepta, porque quien realiza la peticion ya demostro
    tener permiso para asignarlo.
    """

    rol: RolUsuario


class UsuarioRespuesta(UsuarioBase):
    id: int
    activo: bool
    fecha_registro: datetime

    model_config = ConfigDict(from_attributes=True)


class Login(BaseModel):
    email: EmailStr
    contrasena: str


class Token(BaseModel):
    access_token: str
    token_type: str
    usuario: UsuarioRespuesta
