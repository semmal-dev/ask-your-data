import duckdb
import pandas as pd
import io
import base64
import matplotlib.pyplot as plt
from .pydantic_models import QueryPlan, QueryResponse

def execute_query(plan: QueryPlan, file_path: str) -> QueryResponse:
    con = duckdb.connect(database=':memory:')
    
    # Load data
    try:
        if file_path.endswith('.csv'):
            con.execute(f"CREATE VIEW data AS SELECT * FROM read_csv_auto('{file_path}')")
        else:
            # For Excel, we might need to use pandas to read and then register
            df = pd.read_excel(file_path)
            con.register('data', df)
    except Exception as e:
        return QueryResponse(answer_text=f"Error loading data: {str(e)}", clarifying_question="Is the file corrupted?")

    # Build SQL
    select_clauses = []
    group_by_clauses = []
    where_clauses = []
    order_by_clauses = []
    
    # Metrics
    if not plan.metrics and not plan.group_by:
        select_clauses.append("*")
    else:
        for m in plan.metrics:
            if m.op == 'count' and m.column is None:
                expr = "COUNT(*)"
            else:
                expr = f"{m.op}({m.column})" # TODO: sanitize column
            
            if m.alias:
                expr += f" AS {m.alias}"
            select_clauses.append(expr)
            
    # Group By
    for col in plan.group_by:
        select_clauses.append(col) # Add group columns to select
        group_by_clauses.append(col)
        
    # Filters
    for f in plan.filters:
        val = f.value
        if isinstance(val, str):
            val = f"'{val}'" # TODO: escape string
        where_clauses.append(f"{f.column} {f.op} {val}")
        
    # Sort
    if plan.sort_by:
        order_by_clauses.append(f"{plan.sort_by.column} {plan.sort_by.direction.upper()}")
        
    # Construct Query
    sql = "SELECT " + ", ".join(select_clauses) + " FROM data"
    if where_clauses:
        sql += " WHERE " + " AND ".join(where_clauses)
    if group_by_clauses:
        sql += " GROUP BY " + ", ".join(group_by_clauses)
    if order_by_clauses:
        sql += " ORDER BY " + ", ".join(order_by_clauses)
        
    sql += f" LIMIT {plan.limit}"
    
    try:
        result_df = con.execute(sql).fetchdf()
        
        # Format response
        # Clean DataFrame (NaN -> None) for JSON compliance
        result_df = result_df.where(pd.notnull(result_df), None)
        table = result_df.to_dict(orient='records')
        
        # Generate answer text (simple summary)
        if len(table) == 1 and len(table[0]) == 1:
            key = list(table[0].keys())[0]
            val = table[0][key]
            answer_text = f"The {key} is {val}."
        elif len(table) > 0:
            answer_text = f"Here are the {len(table)} results matching your query."
        else:
            answer_text = "No results found."

        # Chart
        chart_base64 = None
        if plan.chart != "none" and len(table) > 0:
            plt.figure(figsize=(10, 6))
            if plan.chart == "bar":
                # Assume first group_by is x, first metric is y
                x = plan.group_by[0]
                y = list(table[0].keys())[0] # heuristic: take first column that is not x?
                # A better way is to find the metric column in result
                # But for MVP let's user first metric logic
                if plan.metrics:
                    y = plan.metrics[0].alias or f"{plan.metrics[0].op}({plan.metrics[0].column})"
                
                # Check if columns exist in df
                if x in result_df.columns and y in result_df.columns:
                     plt.bar(result_df[x], result_df[y])
                     plt.xticks(rotation=45)
                     plt.title(f"{y} by {x}")

            elif plan.chart == "line":
                if plan.date_range:
                    x = plan.date_range.column
                    y = plan.metrics[0].alias or f"{plan.metrics[0].op}({plan.metrics[0].column})"
                    if x in result_df.columns and y in result_df.columns:
                        plt.plot(result_df[x], result_df[y])
                        plt.title(f"{y} over time")
            
            img = io.BytesIO()
            plt.savefig(img, format='png', bbox_inches='tight')
            img.seek(0)
            chart_base64 = base64.b64encode(img.getvalue()).decode()
            plt.close()

        return QueryResponse(
            answer_text=answer_text,
            table=table,
            chart_base64=chart_base64,
            query_plan=plan
        )
        
    except Exception as e:
        return QueryResponse(answer_text=f"Execution error: {str(e)}", clarifying_question="Query could not be executed.")
