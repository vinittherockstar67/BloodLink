from pydantic import BaseModel, EmailStr, Field, root_validator
from datetime import datetime

# USer Schema
class UserBase(BaseModel):
    full_name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str = Field(min_length=15)
    confirm_password: str

    @root_validator(skip_on_failure=True)
    def check_password(cls, values):
        password=values["password"]
        confirm_password=values["confirm_password"]

        if len(password.encode("utf-8"))> 72:
            raise ValueError("Password Cannot Exceed 72 Bytes")

        if password != confirm_password:
            raise ValueError("Password do not Match")
        
        return values

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: str=Field(min_length=2, max_length=50)
    class Config:
        anystr_strip_whitespace = True
        extra="forbid"

class UserResponse(UserBase):
    id: str
    is_active: bool
    created_at: datetime

# Token Schema
class Token(BaseModel):
    access_token: str
    token_type: str