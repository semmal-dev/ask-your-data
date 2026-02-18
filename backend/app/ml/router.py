from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import db, models
from ..auth.router import get_current_user
from ..utils.file_handling import get_preview_and_schema 
from .insight_engine import generate_auto_insights
import pandas as pd
import json

router = APIRouter(prefix="/datasets", tags=["insights"])

@router.get("/{dataset_id}/auto-insights")
def get_auto_insights(
    dataset_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(db.get_db)
):
    dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    try:
        # Load Data
        df = pd.read_csv(dataset.stored_path) if dataset.stored_path.endswith('.csv') else pd.read_excel(dataset.stored_path)
        
        # Run Universal Insight Engine
        insights = generate_auto_insights(df)
        
        return insights

    except Exception as e:
        print(f"Insight Error: {e}")
        # Return a graceful fallback instead of 500? Use empty insight structure.
        raise HTTPException(status_code=500, detail=str(e))
