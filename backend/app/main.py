from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.database import engine, Base
from app.routes import auth

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Sistema Inteligente de Gestión Gastronómica",
    description="API para gestión de emprendimientos gastronómicos de Cochabamba",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)

@app.get("/")
def root():
    return {
        "message": "Sistema Gastronómico API funcionando",
        "version": "1.0.0",
        "status": "ok"
    }