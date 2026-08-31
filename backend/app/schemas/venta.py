from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class VentaCrear(BaseModel):
    """Datos que acepta el registro de una venta.

    No incluye el total: lo calcula el servidor a partir de la cantidad y el
    precio. Aceptarlo del cliente permitiria registrar una venta de diez
    unidades a veinte bolivianos con un total de cero.
    """

    producto: str = Field(min_length=1, max_length=100)
    cantidad: int = Field(gt=0, le=100_000)
    precio_unitario: Decimal = Field(gt=0, le=Decimal("99999999.99"), decimal_places=2)


class VentaRespuesta(BaseModel):
    id: int
    producto: str
    cantidad: int
    precio_unitario: Decimal
    total: Decimal
    fecha: datetime
    usuario_id: int

    model_config = ConfigDict(from_attributes=True)


class ResumenVentas(BaseModel):
    """Cifras agregadas que muestra la tarjeta de ventas del panel."""

    cantidad_ventas: int
    total_vendido: Decimal
