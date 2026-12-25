from passlib.context import CryptContext
import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from jose import jwt

load_dotenv()

SECRET_KEY=os.environ["SECRET_KEY"]
ALGORITHM=os.environ["ALGORITHM"]
ACCESS_TOKEN_EXPIRE_MINUTES=int(os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"])

pwd_context = CryptContext(schemes=["bcrypt"], bcrypt__truncate_error=True)

def hash_password(password:str):
    return pwd_context.hash(password)

def verify_password(password: str, hashed_password: str):
    if len(password.encode("utf-8"))>72:
        return False
    return pwd_context.verify(password, hashed_password)

def create_access_token(user_id:str):
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload={
        "sub":user_id,
        "exp":expire
    }

    return jwt.encode(payload,SECRET_KEY, algorithm=ALGORITHM)