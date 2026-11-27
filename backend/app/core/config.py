from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Backend settings.

    Values come from the environment, then `.env.local`, then `.env` (all git-ignored).
    Unknown keys are ignored so one env file can serve several tools.
    """

    model_config = SettingsConfigDict(env_file=(".env", ".env.local"), extra="ignore")

    app_name: str = "Stylinger API"
    app_version: str = "0.2.0"
    debug: bool = False

    # Supabase (local stack in development: `supabase status -o env`)
    supabase_url: str = "http://127.0.0.1:54321"
    supabase_anon_key: str = ""
    # Used only for the lockout bookkeeping functions (FR-150); never sent to clients.
    supabase_service_role_key: str = ""

    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001"]


settings = Settings()
