import shutil
import os
import uuid
import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from .. import db, models, schemas
from ..auth.router import get_current_user
from ..utils.file_handling import save_upload, validate_file, get_preview_and_schema
from ..config import settings

router = APIRouter(prefix="/datasets", tags=["datasets"])

@router.post("/upload", response_model=schemas.Dataset)
async def upload_dataset(
    name: str = Form(...),
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(db.get_db)
):
    validate_file(file)
    
    dataset_id = str(uuid.uuid4())
    user_id = current_user.id if current_user else "single"
    
    # Save file
    try:
        user_dir = os.path.join(settings.UPLOAD_DIR, str(user_id))
        if not os.path.exists(user_dir):
            os.makedirs(user_dir)
            
        file_path = os.path.join(user_dir, dataset_id, file.filename)
        # We need to save it. But wait, save_upload function I wrote expects specific args. 
        # Let's fix save_upload usage or implementation.
        # My previous save_upload implementation: def save_upload(file: UploadFile, dataset_id: str, user_id: int | str = "single") -> str
        
        # It handles directory creation.
        # But we can't consume the file twice.
        # So we should save it first.
        
        # Reset file cursor just in case validation read it (it didn't in my impl)
        await file.seek(0)
        
        saved_path = f"{dataset_id}/{file.filename}" # relative path to storage root? No, absolute path needed for execution?
        # Let's store absolute path in DB for simplicity, or relative to UPLOAD_DIR.
        # save_upload returns absolute path.
        
        abs_path = save_upload(file, dataset_id, user_id)
        
        # Profile
        schema, row_count, preview = get_preview_and_schema(abs_path)
        
        # Store in DB
        db_dataset = models.Dataset(
            id=dataset_id,
            user_id=current_user.id if current_user else None,
            name=name,
            original_filename=file.filename,
            stored_path=abs_path
        )
        db.add(db_dataset)
        db.commit()
        
        db_profile = models.DatasetProfile(
            dataset_id=dataset_id,
            schema_json=json.dumps(schema),
            row_count=row_count,
            preview_json=json.dumps(preview)
        )
        db.add(db_profile)
        db.commit()
        db.refresh(db_dataset)
        
        return db_dataset

    except Exception as e:
        # Cleanup if something failed
        # shutil.rmtree(os.path.join(settings.UPLOAD_DIR, str(user_id), dataset_id), ignore_errors=True)
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{dataset_id}", response_model=schemas.Dataset)
def get_dataset(dataset_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(db.get_db)):
    dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    # Check ownership if not single user
    if settings.AUTH_ENABLED and dataset.user_id != current_user.id:
         raise HTTPException(status_code=403, detail="Not authorized")
    return dataset

@router.get("/{dataset_id}/history", response_model=list[schemas.QAHistory])
def get_history(dataset_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(db.get_db)):
    dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if settings.AUTH_ENABLED and dataset.user_id != current_user.id:
         raise HTTPException(status_code=403, detail="Not authorized")
         
    history = db.query(models.QAHistory).filter(models.QAHistory.dataset_id == dataset_id).order_by(models.QAHistory.created_at.desc()).limit(20).all()
    return history
