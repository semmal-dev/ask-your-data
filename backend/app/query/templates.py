from .pydantic_models import QueryPlan, Metric, Sort

def match_template(question: str, schema: dict) -> QueryPlan | None:
    q = question.lower()
    columns = list(schema.keys())
    
    # Simple keyword matching
    
    # Total/Sum
    if "total" in q or "sum" in q:
        # Try to find a numeric column mentioned
        for col in columns:
            if col.lower() in q:
                return QueryPlan(
                    intent="summary",
                    metrics=[Metric(op="sum", column=col)],
                    limit=1
                )

    # Count records
    if "record" in q or "row" in q or "count" in q:
            return QueryPlan(
            intent="summary",
            metrics=[Metric(op="count", column=None)],
            limit=1
        )

    # Top N
    if "top" in q:
        # "top 5 products by revenue"
        import re
        limit_match = re.search(r"top (\d+)", q)
        limit = int(limit_match.group(1)) if limit_match else 5
        
        # Find numeric column for sorting
        # Find categorical column for grouping?
        # This is hard without LLM, but we can try simple heuristics
        # For now, just return None if complexity is high, or return a guess
        pass

    # Average
    if "average" in q or "avg" in q or "mean" in q:
        for col in columns:
            if col.lower() in q:
                return QueryPlan(
                    intent="summary",
                    metrics=[Metric(op="avg", column=col)],
                    limit=1
                )
                
    # Max/Min
    if "max" in q or "highest" in q:
        for col in columns:
            if col.lower() in q:
                return QueryPlan(
                    intent="summary",
                    metrics=[Metric(op="max", column=col)],
                    limit=1
                )
    if "min" in q or "lowest" in q:
        for col in columns:
            if col.lower() in q:
                return QueryPlan(
                    intent="summary",
                    metrics=[Metric(op="min", column=col)],
                    limit=1
                )

    # Show data / Preview
    if "show" in q or "list" in q or "data" in q or "preview" in q:
        return QueryPlan(
            intent="filter",
            metrics=[],
            filters=[],
            limit=10
        )

    return None
