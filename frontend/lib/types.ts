export interface User {
  id: number;
  email: string;
}

export interface DatasetProfile {
  schema_json: string;
  row_count: number;
  preview_json: string;
}

export interface Dataset {
  id: string;
  name: string;
  original_filename: string;
  created_at: string;
  user_id?: number;
  profile?: DatasetProfile;
}

export interface Metric {
  op: "sum" | "avg" | "count" | "min" | "max";
  column: string | null;
  alias?: string;
}

export interface Filter {
  column: string;
  op: "=" | "!=" | "in" | "contains" | ">=" | "<=" | ">" | "<";
  value: string | number | number[];
}

export interface QueryPlan {
  intent: string;
  metrics: Metric[];
  filters: Filter[];
  group_by: string[];
  limit: number;
  time_grain?: "day" | "week" | "month" | "year";
  chart: "none" | "bar" | "line";
  clarifying_question?: string;
}

export interface QAHistory {
  id: number;
  dataset_id: string;
  question: string;
  queryplan_json: string;
  answer_text: string;
  table_json: string; // JSON string of list of dicts
  chart_base64?: string;
  exec_ms: number;
  created_at: string;
}

export interface QueryResponse {
  answer_text: string;
  table: Record<string, any>[] | null;
  chart_base64: string | null;
  query_plan: QueryPlan | null;
  explanation: string | null;
  clarifying_question: string | null;
}
