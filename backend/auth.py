from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], bcrypt__truncate_error=True)

def hash_password(password:str):
    return pwd_context.hash(password)

def verify_password(password: str, hashed_password: str):
    if len(password.encode("utf-8"))>72:
        return False
    return pwd_context.verify(password, hashed_password)