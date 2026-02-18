from typing import List, Literal, Optional, Any, Union
from pydantic import BaseModel, Field

class Metric(BaseModel):
    op: Literal["sum", "avg", "count", "min", "max"]
    column: Optional[str] = None # None for count(*)
    alias: Optional[str] = None

class Filter(BaseModel):
    column: str
    op: Literal["=", "!=", "in", "contains", ">=", "<=", ">", "<"]
    value: Union[str, int, float, List[Union[str, int, float]]]

class DateRange(BaseModel):
    column: str
    start: Optional[str] = None
    end: Optional[str] = None

class Sort(BaseModel):
    column: str
    direction: Literal["asc", "desc"] = "desc"

class QueryPlan(BaseModel):
    intent: Literal["summary", "trend", "top_n", "compare", "groupby", "filter", "unknown"]
    metrics: List[Metric] = []
    filters: List[Filter] = []
    date_range: Optional[DateRange] = None
    group_by: List[str] = []
    sort_by: Optional[Sort] = None
    limit: int = Field(default=20, le=100)
    time_grain: Optional[Literal["day", "week", "month", "year"]] = None
    chart: Literal["none", "bar", "line"] = "none"
    clarifying_question: Optional[str] = None

class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer_text: str
    table: Optional[List[dict]] = None
    chart_base64: Optional[str] = None
    query_plan: Optional[QueryPlan] = None
    explanation: Optional[str] = None
    clarifying_question: Optional[str] = None
