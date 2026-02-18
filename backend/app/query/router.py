from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import db, models, schemas
from ..auth.router import get_current_user
from .pydantic_models import QueryRequest, QueryResponse
from .llm import generate_query_plan
from .validation import validate_query_plan
from .engine import execute_query
import json

router = APIRouter(prefix="/query", tags=["query"])

@router.post("/{dataset_id}", response_model=QueryResponse)
async def ask_question(
    dataset_id: str, 
    request: QueryRequest, 
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(db.get_db)
):
    # Get Dataset
    dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Get Profile
    if not dataset.profile:
         raise HTTPException(status_code=400, detail="Dataset profile missing")
         
    schema = json.loads(dataset.profile.schema_json)
    preview = json.loads(dataset.profile.preview_json)
    
    # Generate Plan
    plan = await generate_query_plan(request.question, schema, preview)
    
    if plan.intent == "unknown":
         # Store failure in history
         history = models.QAHistory(
            dataset_id=dataset_id,
            question=request.question,
            queryplan_json=plan.model_dump_json(),
            answer_text="I could not understand the question.",
            table_json="[]",
            exec_ms=0
         )
         db.add(history)
         db.commit()
         answer = plan.clarifying_question or "I could not understand the question."
         db.add(history)
         db.commit()
         return QueryResponse(answer_text=answer, clarifying_question=plan.clarifying_question)

    # Validate Plan
    errors = validate_query_plan(plan, schema)
    if errors:
         return QueryResponse(
             answer_text="I generated a plan but it seems invalid for this dataset.",
             clarifying_question=f"Errors: {'; '.join(errors)}"
         )

    # Execute Plan
    import time
    start_time = time.time()
    response = execute_query(plan, dataset.stored_path)
    exec_ms = int((time.time() - start_time) * 1000)
    
    # Store History
    history = models.QAHistory(
        dataset_id=dataset_id,
        question=request.question,
        queryplan_json=plan.model_dump_json(),
        answer_text=response.answer_text,
        table_json=json.dumps(response.table) if response.table else "[]",
        chart_base64=response.chart_base64,
        exec_ms=exec_ms
    )
    db.add(history)
    db.commit()
    
    return response
