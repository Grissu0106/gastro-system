"""Dependencias de autenticacion y autorizacion.

Un endpoint se protege declarando una de estas funciones entre sus parametros.
FastAPI la ejecuta antes que el cuerpo del endpoint, de modo que el codigo de
la ruta solo se ejecuta si la comprobacion paso.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.usuario import RolUsuario, Usuario
from app.seguridad import decodificar_token

esquema_bearer = HTTPBearer(description="Token obtenido en POST /auth/login")

_CREDENCIALES_INVALIDAS = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Token inválido o expirado",
    headers={"WWW-Authenticate": "Bearer"},
)


def obtener_usuario_actual(
    credenciales: HTTPAuthorizationCredentials = Depends(esquema_bearer),
    db: Session = Depends(get_db),
) -> Usuario:
    """Devuelve el usuario correspondiente al token recibido.

    El usuario se vuelve a consultar en la base de datos en lugar de confiar en
    el contenido del token. Un token sigue siendo valido hasta que expira, por
    lo que su contenido puede haber quedado desactualizado: la cuenta pudo
    desactivarse o cambiar de rol despues de emitirlo.
    """
    contenido = decodificar_token(credenciales.credentials)
    if contenido is None:
        raise _CREDENCIALES_INVALIDAS

    email = contenido.get("sub")
    if not email:
        raise _CREDENCIALES_INVALIDAS

    usuario = db.query(Usuario).filter(Usuario.email == email).first()
    if usuario is None:
        raise _CREDENCIALES_INVALIDAS

    if not usuario.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La cuenta está desactivada",
        )

    return usuario


def requiere_rol(*roles_permitidos: RolUsuario):
    """Construye una dependencia que exige uno de los roles indicados.

    Uso:

        @router.get("/reportes", dependencies=[Depends(requiere_rol(RolUsuario.ADMIN))])
    """

    def verificar(usuario: Usuario = Depends(obtener_usuario_actual)) -> Usuario:
        if usuario.rol not in [rol.value for rol in roles_permitidos]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos para realizar esta acción",
            )
        return usuario

    return verificar
