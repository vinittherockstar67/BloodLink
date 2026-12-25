from datetime import datetime, timezone, timedelta
from database import users
from auth import hash_password
from schemas import UserCreate

def get_user_by_email(email: str):
    return users.find_one({"email":email.strip().lower()})

IST = timezone(timedelta(hours=5,minutes=30))
def create_user(user: UserCreate):
    new_user={
        "full_name":user.full_name.strip(),
        "email":user.email.strip().lower(),
        "hashed_password":hash_password(user.password),
        "is_active":True,
        "Created_at":datetime.now(IST)
    }

    result = users.insert_one(new_user)

    return{
        "id": str(result.inserted_id),
        "full_name": new_user["full_name"],
        "email": new_user["email"],
        "is_active": new_user["is_active"],
        "created_at": new_user["created_at"]
    }