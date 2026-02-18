from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import List, Optional, Any

# User schemas
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# Dataset schemas
class DatasetBase(BaseModel):
    name: str

class DatasetCreate(DatasetBase):
    pass

class DatasetProfile(BaseModel):
    schema_json: str
    row_count: int
    preview_json: str
    class Config:
        from_attributes = True

class Dataset(DatasetBase):
    id: str
    original_filename: str
    created_at: datetime
    profile: Optional[DatasetProfile] = None
    class Config:
        from_attributes = True

# QA History schemas
class QAHistoryBase(BaseModel):
    question: str

class QAHistory(QAHistoryBase):
    id: int
    dataset_id: str
    answer_text: str
    table_json: Optional[str] = None
    chart_base64: Optional[str] = None
    exec_ms: Optional[int] = 0
    created_at: datetime
    class Config:
        from_attributes = True

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
