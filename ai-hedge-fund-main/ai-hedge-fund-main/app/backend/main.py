"""
StockPulse AI — Backend Main
Simplified FastAPI server with analysis endpoint.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from app.backend.routes.analysis import router as analysis_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="StockPulse AI API",
    description="Multi-agent stock analysis with convergent recommendations",
    version="1.0.0",
)

# CORS - allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include analysis routes
app.include_router(analysis_router)


@app.get("/")
async def root():
    return {
        "name": "StockPulse AI",
        "version": "1.0.0",
        "description": "Multi-agent stock analysis engine",
    }
