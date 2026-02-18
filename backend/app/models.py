from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, DateTime, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    datasets = relationship("Dataset", back_populates="owner")

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String, primary_key=True, index=True) # UUID
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Nullable for single user mode
    name = Column(String)
    original_filename = Column(String)
    stored_path = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    owner = relationship("User", back_populates="datasets")
    profile = relationship("DatasetProfile", back_populates="dataset", uselist=False)
    queries = relationship("QAHistory", back_populates="dataset")

class DatasetProfile(Base):
    __tablename__ = "dataset_profiles"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(String, ForeignKey("datasets.id"))
    schema_json = Column(Text) # JSON string of columns and types
    row_count = Column(Integer)
    preview_json = Column(Text) # JSON string of top 10 rows
    created_at = Column(DateTime, default=datetime.utcnow)
    
    dataset = relationship("Dataset", back_populates="profile")

class QAHistory(Base):
    __tablename__ = "qa_history"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(String, ForeignKey("datasets.id"))
    question = Column(String)
    queryplan_json = Column(Text)
    answer_text = Column(Text)
    table_json = Column(Text) # JSON string of the result table
    chart_base64 = Column(Text, nullable=True)
    exec_ms = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    dataset = relationship("Dataset", back_populates="queries")
