from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencias import obtener_usuario_actual
from app.models.usuario import Usuario
from app.models.venta import Venta
from app.schemas.venta import ResumenVentas, VentaCrear, VentaRespuesta

router = APIRouter(prefix="/ventas", tags=["Ventas"])


@router.post("", response_model=VentaRespuesta)
def registrar_venta(
    datos: VentaCrear,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(obtener_usuario_actual),
):
    """Registra una venta a nombre del usuario autenticado.

    El total se calcula aqui y el usuario se toma del token, no del cuerpo de
    la peticion: son datos que el cliente no debe poder elegir.
    """
    venta = Venta(
        producto=datos.producto.strip(),
        cantidad=datos.cantidad,
        precio_unitario=datos.precio_unitario,
        total=datos.precio_unitario * datos.cantidad,
        usuario_id=usuario.id,
    )
    db.add(venta)
    db.commit()
    db.refresh(venta)
    return venta


@router.get("", response_model=list[VentaRespuesta])
def listar_ventas(
    db: Session = Depends(get_db),
    _usuario: Usuario = Depends(obtener_usuario_actual),
    limite: int = Query(default=50, ge=1, le=200),
):
    """Devuelve las ventas, de la mas reciente a la mas antigua.

    El limite evita que la respuesta crezca sin control a medida que se
    acumulan registros.
    """
    return (
        db.query(Venta)
        .order_by(Venta.fecha.desc(), Venta.id.desc())
        .limit(limite)
        .all()
    )


@router.get("/resumen", response_model=ResumenVentas)
def resumen_ventas(
    db: Session = Depends(get_db),
    _usuario: Usuario = Depends(obtener_usuario_actual),
):
    """Cifras agregadas para la tarjeta de ventas del panel."""
    cantidad, total = db.query(
        func.count(Venta.id), func.coalesce(func.sum(Venta.total), 0)
    ).one()

    return ResumenVentas(
        cantidad_ventas=cantidad,
        total_vendido=Decimal(total),
    )
