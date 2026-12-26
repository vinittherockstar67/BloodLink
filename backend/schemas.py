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

class ChangePassword(BaseModel):
    current_password: str=Field(min_length=1)
    new_password: str=Field(min_length=15)
    confirm_password:str
    
    @root_validator(skip_on_failure=True)
    def check_passwords(cls, values):
        current=values["current_password"]
        new=values["new_password"]
        confirm=values["confirm_password"]

        if len(new.encode("utf-8"))>72:
            raise ValueError("Password Cannot Exceed 72 Bytes")
        if current==new:
            raise ValueError("New Password must be Different.")
        if new!=confirm:
            raise ValueError("Passwords don not Match")
        return values

class UserResponse(UserBase):
    id: str
    is_active: bool
    created_at: datetime

# Token Schema
class Token(BaseModel):
    access_token: str
    token_type: str