from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencias import obtener_usuario_actual, requiere_rol
from app.models.usuario import RolUsuario, Usuario
from app.schemas.usuario import (
    Login,
    Token,
    UsuarioCrear,
    UsuarioCrearComoAdmin,
    UsuarioRespuesta,
)
from app.seguridad import crear_token, hashear_contrasena, verificar_contrasena

router = APIRouter(prefix="/auth", tags=["Autenticación"])

# Rol asignado a quien se registra por su cuenta. El registro publico
# corresponde a una persona que da de alta su propio negocio; las cuentas de
# empleado las crea despues el propietario, y las de administrador otro
# administrador.
ROL_POR_DEFECTO = RolUsuario.PROPIETARIO


def _crear_usuario(db: Session, datos: UsuarioCrear, rol: RolUsuario) -> Usuario:
    existente = db.query(Usuario).filter(Usuario.email == datos.email).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya está registrado",
        )

    nuevo = Usuario(
        nombre=datos.nombre,
        email=datos.email,
        contrasena=hashear_contrasena(datos.contrasena),
        rol=rol.value,
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


@router.post("/registro", response_model=UsuarioRespuesta)
def registrar(usuario: UsuarioCrear, db: Session = Depends(get_db)):
    """Registro publico. El rol lo asigna el servidor, no el cliente."""
    return _crear_usuario(db, usuario, ROL_POR_DEFECTO)


@router.post(
    "/usuarios",
    response_model=UsuarioRespuesta,
    dependencies=[Depends(requiere_rol(RolUsuario.ADMIN))],
)
def crear_usuario_con_rol(usuario: UsuarioCrearComoAdmin, db: Session = Depends(get_db)):
    """Crea una cuenta con un rol explicito. Requiere sesion de administrador."""
    return _crear_usuario(db, usuario, usuario.rol)


@router.post("/login", response_model=Token)
def login(datos: Login, db: Session = Depends(get_db)):
    usuario = db.query(Usuario).filter(Usuario.email == datos.email).first()

    # La misma respuesta para email inexistente y contrasena incorrecta:
    # distinguirlas permitiria averiguar que emails estan registrados.
    if not usuario or not verificar_contrasena(datos.contrasena, usuario.contrasena):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
        )

    if not usuario.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La cuenta está desactivada",
        )

    token = crear_token({"sub": usuario.email, "rol": usuario.rol})
    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": usuario,
    }


@router.get("/yo", response_model=UsuarioRespuesta)
def usuario_autenticado(usuario: Usuario = Depends(obtener_usuario_actual)):
    """Devuelve los datos del usuario del token.

    El frontend lo usa al recargar la pagina para saber si el token guardado
    sigue siendo valido.
    """
    return usuario
