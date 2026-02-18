from app.query.validation import validate_query_plan
from app.query.pydantic_models import QueryPlan, Metric, Filter
from app.query.templates import match_template

def test_query_plan_validation():
    schema = {"name": "string", "age": "int", "sales": "float"}
    
    # Valid plan
    plan = QueryPlan(
        intent="summary",
        metrics=[Metric(op="sum", column="sales")],
        limit=10
    )
    errors = validate_query_plan(plan, schema)
    assert not errors

    # Invalid column
    plan = QueryPlan(
        intent="summary",
        metrics=[Metric(op="sum", column="revenue")] # revenue not in schema
    )
    errors = validate_query_plan(plan, schema)
    assert "Metric column 'revenue' not found" in errors[0]

    # Invalid filter
    plan = QueryPlan(
        intent="filter",
        filters=[Filter(column="region", op="=", value="US")] # region not in schema
    )
    errors = validate_query_plan(plan, schema)
    assert "Filter column 'region' not found" in errors[0]

def test_template_matching():
    schema = {"revenue": "float", "date": "datetime"}
    
    # Total revenue
    plan = match_template("what is the total revenue?", schema)
    assert plan is not None
    assert plan.intent == "summary"
    assert plan.metrics[0].column == "revenue"
    assert plan.metrics[0].op == "sum"

    # Count records
    plan = match_template("count records", schema)
    assert plan.intent == "summary"
    assert plan.metrics[0].op == "count"
