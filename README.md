
# 🧠 AskYourData (MVP)

> **Analyze your CSV/Excel files with English questions. Zero hallucinations for numeric results.**

AskYourData is a secure, production-ready web application that empowers users to upload spreadsheets and ask questions in plain English. Instead of relying on LLMs to *guess* answers, it generates a strict execution plan (Python/Pandas/DuckDB) to compute results safely and accurately.

## ✨ Key Features

- **No Hallucinations**: Answers are computed directly from data using code execution. The LLM only plans *how* to answer.
- **Universal Insight Engine**: Automatically detects trends, anomalies, and key drivers in your data upon upload.
- **Premium UI/UX**: Modern glassmorphism design, bento-grid layouts, and fluid animations.
- **Secure by Design**: Hand-crafted "Query Plan" intermediate layer prevents arbitrary code execution. Data rows are never sent to the LLM.
- **Data Privacy**: Only schemas and small samples are shared with the LLM; the full dataset remains local/private.
- **Interactive Visualizations**: Generates charts (Bar, Line, etc.) on the fly.
- **History Tracking**: Keeps a history of your Q&A session.

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS v4, Custom Glassmorphism System
- **Components**: Reusable UI components (GlassCard, SlideOver, specialized charts)
- **State Management**: React Hooks

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Data Processing**: DuckDB, Pandas
- **LLM Orchestration**: Custom "Insight Engine" with robust fallback mechanisms
- **Database**: SQLite (for metadata & history)

## 🚀 Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+ (LTS)
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/ask-your-data.git
cd ask-your-data
```

### 2. Backend Setup
Navigate to the `backend` directory:
```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
```

**Configure Environment Variables:**
Create a `.env` file in the `backend/` directory based on the example below.

```ini
# backend/.env

# App Settings
APP_NAME="AskYourData"
APP_SINGLE_USER=true
AUTH_ENABLED=false

# LLM Configuration (Choose ONE provider)

# Option 1: OpenAI
LLM_API_KEY=sk-proj-...
LLM_MODEL=gpt-4o

# Option 2: Google Gemini (Free Tier Available)
# LLM_API_KEY=AIzaSy...
# LLM_MODEL=gemini-1.5-flash

# Option 3: Groq (Fast & Free)
# LLM_BASE_URL=https://api.groq.com/openai/v1
# LLM_API_KEY=gsk_...
# LLM_MODEL=llama3-70b-8192

# Option 4: Local Ollama
# LLM_BASE_URL=http://localhost:11434/v1
# LLM_API_KEY=ollama
# LLM_MODEL=qwen2.5:14b
```

Run the backend server:
```bash
uvicorn app.main:app --reload
```
The API will be available at `http://localhost:8000`.

### 3. Frontend Setup
Open a new terminal and navigate to the `frontend` directory:
```bash
cd frontend
npm install
npm run dev
```
The application will be available at `http://localhost:3000`.

## 🛡️ Security

- **Environment Variables**: API keys are stored in `.env` (ignored by git).
- **Sandboxed Execution**: The system parses the LLM's plan into a safe JSON structure before executing any code.
- **Input Validation**: Strict file type and size limits are enforced.

## 🤝 Contributing

Contributions are welcome! Please fork the repository and submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.
