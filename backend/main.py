from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import os
from dotenv import load_dotenv
from pymongo.errors import DuplicateKeyError
from schemas import UserCreate, UserResponse, UserLogin, Token
from crud import create_user, authenticate_user, get_user_by_id
from auth import create_access_token, verify_access_token

# Initaial Point of FastAPI app
app=FastAPI(
    title=os.getenv("APP_NAME", "Blood Link"),
    description="API for Blood link Application",
    version=os.getenv("APP_VERSION", "1.0.0")
)

security=HTTPBearer(auto_error=False)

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

# Get the status of Logged In User
def get_current_user(credentials:HTTPAuthorizationCredentials = Depends(security)):
    error=HTTPException(status_code=401, detail="Please Login Again", headers={"WWW-Authenticate":"Bearer"})
    if not credentials:
        raise error
    
    user_id=verify_access_token(credentials.credentials)

    if not user_id:
        raise error
    
    user = get_user_by_id(user_id)
    if not user or not user["is_active"]:
        raise error
    
    user["id"]=str(user.pop("_id"))
    return user

# USer Profile
@app.get("/users/me", response_model=UserResponse)
def get_profile(user=Depends(get_current_user)):
    return user