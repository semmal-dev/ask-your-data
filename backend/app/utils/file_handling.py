import os
import shutil
from fastapi import UploadFile, HTTPException
import pandas as pd
from ..config import settings

def validate_file(file: UploadFile):
    if not file.filename.endswith(('.csv', '.xlsx')):
        raise HTTPException(status_code=400, detail="Only CSV and XLSX files are allowed.")
    
    # Check file size (approximate using seek if needed, or by reading chunks)
    # Here we rely on content-length header if available or read chunk
    # But for MVP, let's just save and check size, or check if too large
    return True

def save_upload(file: UploadFile, dataset_id: str, user_id: int | str = "single") -> str:
    user_dir = os.path.join(settings.UPLOAD_DIR, str(user_id))
    dataset_dir = os.path.join(user_dir, dataset_id)
    os.makedirs(dataset_dir, exist_ok=True)
    
    file_path = os.path.join(dataset_dir, file.filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save file: {str(e)}")
        
    # Check size after save
    if os.path.getsize(file_path) > settings.APP_MAX_FILE_MB * 1024 * 1024:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=f"File exceeds max size of {settings.APP_MAX_FILE_MB}MB")

    return file_path

def get_preview_and_schema(file_path: str):
    try:
        if file_path.endswith('.csv'):
            df = pd.read_csv(file_path, nrows=100) # Read enough to infer types, we will limit rows later
        else:
            df = pd.read_excel(file_path, nrows=100)
            
        row_count = 0 
        # Getting exact row count can be expensive for huge files, 
        # but for MVP < 200k rows, we can just read len, or use efficient line count
        if file_path.endswith('.csv'):
             with open(file_path, 'rb') as f:
                row_count = sum(1 for _ in f) - 1 # minus header
        else:
             row_count = len(pd.read_excel(file_path, usecols=[0])) # slower but works
        
        if row_count > settings.APP_MAX_ROWS:
             raise HTTPException(status_code=400, detail=f"Dataset exceeds max rows limit of {settings.APP_MAX_ROWS}")

        # Schema
        schema = {col: str(dtype) for col, dtype in df.dtypes.items()}
        
        # Preview (top 10)
        # Clean DataFrame (NaN -> None) for JSON compliance
        df = df.where(pd.notnull(df), None)
        preview = df.head(10).to_dict(orient='records')
        
        return schema, row_count, preview
        
    except Exception as e:
         if isinstance(e, HTTPException): raise e
         raise HTTPException(status_code=400, detail=f"Failed to process file: {str(e)}")
