"""Crea usuarios de prueba para el entorno de desarrollo.

Uso, desde la carpeta backend/ y con el entorno virtual activado:

    python -m scripts.crear_usuarios_prueba            # crea los que falten
    python -m scripts.crear_usuarios_prueba --reiniciar  # borra y vuelve a crear

Por que hace falta: las contrasenas se guardaban con SHA-256 y ahora se usan
hashes bcrypt (ver ADR-003). Las cuentas creadas antes de ese cambio tienen un
hash que ya no es valido y no pueden iniciar sesion. Este script deja la base
en un estado conocido para poder probar el frontend.

Las contrasenas de abajo son deliberadamente publicas: solo sirven para el
entorno local. El script se niega a ejecutarse contra una base que no este en
localhost, para que no puedan usarse por accidente en un servidor real.
"""

import argparse
import sys
from urllib.parse import urlparse

from pydantic import ValidationError

from app.config import DATABASE_URL
from app.database.database import Base, SessionLocal, engine
from app.models.usuario import RolUsuario, Usuario
from app.schemas.usuario import UsuarioCrearComoAdmin
from app.seguridad import hashear_contrasena

ANFITRIONES_LOCALES = {"localhost", "127.0.0.1", "::1", ""}

USUARIOS_DE_PRUEBA = [
    {
        "nombre": "Administrador de Prueba",
        "email": "admin@gastro.bo",
        "contrasena": "Admin12345",
        "rol": RolUsuario.ADMIN,
    },
    {
        "nombre": "Grisly Lizarazu",
        "email": "propietario@gastro.bo",
        "contrasena": "Propietario12345",
        "rol": RolUsuario.PROPIETARIO,
    },
    {
        "nombre": "Empleado de Prueba",
        "email": "empleado@gastro.bo",
        "contrasena": "Empleado12345",
        "rol": RolUsuario.EMPLEADO,
    },
]


def verificar_que_son_validos() -> None:
    """Valida los datos con el mismo schema que usa la API.

    El script escribe directamente en la base de datos, sin pasar por los
    endpoints, de modo que nada garantiza por si solo que los usuarios que crea
    sean aceptables para la API. Ya ocurrio una vez: se usaron correos con el
    dominio '.local', que Pydantic rechaza por ser de uso reservado. Los
    usuarios se creaban sin error, pero era imposible iniciar sesion con ellos
    porque el login fallaba en la validacion antes de comprobar la contrasena.

    Validar aqui convierte ese fallo silencioso en un error inmediato.
    """
    for datos in USUARIOS_DE_PRUEBA:
        try:
            UsuarioCrearComoAdmin(
                nombre=datos["nombre"],
                email=datos["email"],
                contrasena=datos["contrasena"],
                rol=datos["rol"],
            )
        except ValidationError as error:
            print(
                f"ERROR: los datos de '{datos['email']}' no pasan la validacion "
                f"de la API, por lo que no se podria iniciar sesion con esa "
                f"cuenta.\n{error}",
                file=sys.stderr,
            )
            sys.exit(1)


def verificar_que_es_local() -> None:
    anfitrion = urlparse(DATABASE_URL).hostname or ""
    if anfitrion not in ANFITRIONES_LOCALES:
        print(
            f"ERROR: la base de datos apunta a '{anfitrion}', que no es local.\n"
            f"Este script solo debe ejecutarse contra una base de desarrollo.",
            file=sys.stderr,
        )
        sys.exit(1)


def main() -> None:
    analizador = argparse.ArgumentParser(description=__doc__)
    analizador.add_argument(
        "--reiniciar",
        action="store_true",
        help="Borra todos los usuarios existentes antes de crear los de prueba.",
    )
    argumentos = analizador.parse_args()

    verificar_que_es_local()
    verificar_que_son_validos()
    Base.metadata.create_all(bind=engine)

    sesion = SessionLocal()
    try:
        if argumentos.reiniciar:
            borrados = sesion.query(Usuario).delete()
            sesion.commit()
            print(f"Usuarios eliminados: {borrados}")

        print()
        for datos in USUARIOS_DE_PRUEBA:
            existente = (
                sesion.query(Usuario).filter(Usuario.email == datos["email"]).first()
            )
            if existente:
                print(f"  ya existe  {datos['email']:28} ({existente.rol})")
                continue

            sesion.add(
                Usuario(
                    nombre=datos["nombre"],
                    email=datos["email"],
                    contrasena=hashear_contrasena(datos["contrasena"]),
                    rol=datos["rol"].value,
                )
            )
            sesion.commit()
            print(f"  creado     {datos['email']:28} ({datos['rol'].value})")

        print("\nCredenciales para iniciar sesion:\n")
        print(f"  {'EMAIL':30} {'CONTRASENA':20} ROL")
        print(f"  {'-' * 30} {'-' * 20} {'-' * 12}")
        for datos in USUARIOS_DE_PRUEBA:
            print(
                f"  {datos['email']:30} {datos['contrasena']:20} {datos['rol'].value}"
            )
        print("\nSolo para desarrollo local.")
    finally:
        sesion.close()


if __name__ == "__main__":
    main()
