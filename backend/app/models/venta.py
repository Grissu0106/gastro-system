from sqlalchemy import Column, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.sql import func

from app.database.database import Base


class Venta(Base):
    """Una venta registrada en el sistema.

    Los importes usan Numeric y no Float. Un Float no puede representar de
    forma exacta la mayoria de los valores decimales: 0.1 + 0.2 no da 0.3, y
    sobre miles de operaciones ese desvio se acumula hasta producir totales que
    no cuadran con la suma manual. Numeric guarda el valor decimal exacto, que
    es lo que corresponde para dinero.
    """

    __tablename__ = "ventas"

    id = Column(Integer, primary_key=True, index=True)
    producto = Column(String(100), nullable=False)
    cantidad = Column(Integer, nullable=False)

    # Precio de una unidad en el momento de la venta. Se guarda aqui, y no se
    # consulta de un catalogo, porque el precio puede cambiar despues y una
    # venta pasada debe conservar el importe con el que realmente se cobro.
    precio_unitario = Column(Numeric(10, 2), nullable=False)

    # Se almacena calculado en lugar de deducirlo en cada consulta, para que el
    # importe cobrado quede registrado de forma explicita.
    total = Column(Numeric(12, 2), nullable=False)

    fecha = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Quien registro la venta. Permite auditar y, mas adelante, filtrar por
    # empleado.
    usuario_id = Column(
        Integer, ForeignKey("usuarios.id"), nullable=False, index=True
    )
