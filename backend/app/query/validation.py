from typing import List
from .pydantic_models import QueryPlan

def validate_query_plan(plan: QueryPlan, schema: dict) -> List[str]:
    errors = []
    columns = set(schema.keys())
    
    # Validate metrics
    for m in plan.metrics:
        if m.column and m.column not in columns:
            errors.append(f"Metric column '{m.column}' not found in dataset")
            
    # Validate filters
    for f in plan.filters:
        if f.column not in columns:
            errors.append(f"Filter column '{f.column}' not found in dataset")
            
    # Validate group_by
    for col in plan.group_by:
        if col not in columns:
            errors.append(f"Group by column '{col}' not found in dataset")
            
    # Validate sort
    if plan.sort_by and plan.sort_by.column not in columns:
        # Sort column can be an alias, which is tricky. 
        # For simplicity, we assume sort column must be in dataset OR be a known alias.
        # But aliases are defined in metrics.
        aliases = {m.alias for m in plan.metrics if m.alias}
        if plan.sort_by.column not in columns and plan.sort_by.column not in aliases:
             errors.append(f"Sort column '{plan.sort_by.column}' not found in dataset or metrics")
             
    # Validate date_range
    if plan.date_range and plan.date_range.column not in columns:
        errors.append(f"Date range column '{plan.date_range.column}' not found in dataset")

    # Validate Chart Rules
    if plan.chart == "line":
        if not plan.time_grain or not plan.date_range:
             # loose validation: maybe just time_grain is enough if we have a date column in group_by
             # strictly: need a date column involved.
             pass
    
    if plan.chart == "bar":
        if not plan.group_by:
            errors.append("Bar chart requires a group_by column")

    return errors
