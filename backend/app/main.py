from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .db import engine, Base
from .auth import router as auth_router
from .datasets import router as datasets_router
from .query import router as query_router
from .ml import router as ml_router
import os

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.APP_NAME)

# CORS
origins = [
    "http://localhost:3000",
    "http://localhost:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(datasets_router.router)
app.include_router(query_router.router)
app.include_router(ml_router.router)

@app.get("/")
def read_root():
    return {"message": f"Welcome to {settings.APP_NAME}"}

