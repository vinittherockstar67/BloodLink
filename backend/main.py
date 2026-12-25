from fastapi import FastAPI, HTTPException
import os
from dotenv import load_dotenv
from pymongo.errors import DuplicateKeyError
from schemas import UserCreate, UserResponse, UserLogin, Token
from crud import create_user, authenticate_user
from auth import create_access_token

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

# User Signup
@app.post("/signup", response_model=UserResponse, status_code=201)
def signup(user: UserCreate):
    try:
        return create_user(user)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Email Already Registred")

# User Login
@app.post("/login", response_model=Token)
def login(user: UserLogin):
    account=authenticate_user(user.email,user.password)

    if not account:
        raise HTTPException(status_code=401, detail="Invalid Email or Password")
    
    token=create_access_token(str(account["_id"]))
    return {
        "access_token":token,
        "token_type":"bearer"
    }