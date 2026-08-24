from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UsuarioBase(BaseModel):
    nombre: str
    email: EmailStr
    rol: str

class UsuarioCrear(UsuarioBase):
    contrasena: str

class UsuarioRespuesta(UsuarioBase):
    id: int
    activo: bool
    fecha_registro: datetime
    
    class Config:
        from_attributes = True

class Login(BaseModel):
    email: EmailStr
    contrasena: str

class Token(BaseModel):
    access_token: str
    token_type: str
    usuario: UsuarioRespuesta