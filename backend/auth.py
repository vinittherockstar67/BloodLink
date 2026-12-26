from passlib.context import CryptContext
import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from jose import jwt, JWTError
from uuid import uuid4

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

# Create Access Token

def create_access_token(user_id:str, token_version:int):
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload={
        "sub":user_id,
        "exp":expire,
        "jti":str(uuid4()),
        "token_version":token_version
    }

    return jwt.encode(payload,SECRET_KEY, algorithm=ALGORITHM)

# Verify Access Token
def verify_access_token(token:str):
    try:
        payload=jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM], options={"require_exp":True, "require_sub":True, "require_jti":True})

        return payload
    except JWTError:
        return None
        