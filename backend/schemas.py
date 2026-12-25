from pydantic import BaseModel, EmailStr
from datetime import datetime

# USer Schema
class UserBase(BaseModel):
    full_name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str
    confirm_password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: str
    is_active: bool
    created_at: datetime

# Token Schema
class Token(BaseModel):
    access_token: str
    token_type: str