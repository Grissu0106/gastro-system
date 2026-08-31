from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import ORIGENES_PERMITIDOS
from app.database.database import Base, engine
from app.routes import auth, ventas

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema Inteligente de Gestión Gastronómica",
    description="API para gestión de emprendimientos gastronómicos de Cochabamba",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES_PERMITIDOS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(ventas.router)


@app.get("/")
def root():
    return {
        "message": "Sistema Gastronómico API funcionando",
        "version": "1.0.0",
        "status": "ok",
    }
