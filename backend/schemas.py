from pydantic import BaseModel, EmailStr, model_validator
from datetime import datetime

# USer Schema
class UserBase(BaseModel):
    full_name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str
    confirm_password: str

    @model_validator(mode="after")
    def check_password(self):
        if self.password != self.confirm_password(self):
            raise ValueError("Password do not Match")
        return self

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