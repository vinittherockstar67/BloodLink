from fastapi import FastAPI, HTTPException
import os
from dotenv import load_dotenv
from pymongo.errors import DuplicateKeyError
from schemas import UserCreate, UserResponse
from crud import create_user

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

# User Registration
@app.post("/signup", response_model=UserResponse, status_code=201)
def signup(user: UserCreate):
    try:
        return create_user(user)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Email Already Registred")