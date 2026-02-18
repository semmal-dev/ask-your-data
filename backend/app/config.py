import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "AskYourData"
    APP_SINGLE_USER: bool = False
    APP_MAX_FILE_MB: int = 10
    APP_MAX_ROWS: int = 200000
    RATE_LIMIT_PER_HOUR: int = 30
    
    AUTH_ENABLED: bool = False
    JWT_SECRET: str = "changeme"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    LLM_BASE_URL: str | None = None
    LLM_API_KEY: str | None = None
    LLM_MODEL: str = "gpt-3.5-turbo"
    
    DATABASE_URL: str = "sqlite:///./sql_app.db"
    UPLOAD_DIR: str = os.path.join(os.getcwd(), "storage")

    class Config:
        env_file = ".env"

settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
