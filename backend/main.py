from fastapi import FastAPI
import os
from dotenv import load_dotenv

# Initaial Point of FastAPI app
app=FastAPI(
    title=os.getenv("APP_NAME", "Blood Link"),
    description="API for Blood link Application",
    version=os.getenv("APP_VERSION", "1.0.0")
)

# Root Endpoint
@app.get("/")
async def root():
    return {"Message": "Welcome to Blood Link API"}

