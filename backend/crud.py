from datetime import datetime, timezone, timedelta, date
from database import users, revoked_tokens, donors, blood_requests
from auth import hash_password, verify_password
from schemas import UserCreate, DonorCreate, calculate_age, BloodRequestCreate
from bson import ObjectId
from pymongo import ReturnDocument, ReturnDocument
from fastapi.encoders import jsonable_encoder
from enums import RequestStatus

def get_user_by_email(email: str):
    return users.find_one({"email":email.strip().lower()})

def get_user_by_id(user_id: str):
    if not ObjectId.is_valid(user_id):
        return None
    return users.find_one(
        {"_id": ObjectId(user_id)},
        {"hashed_password":0}
    )

IST = timezone(timedelta(hours=5,minutes=30))
def create_user(user: UserCreate):
    new_user={
        "token_version":0,
        "full_name":user.full_name.strip(),
        "email":user.email.strip().lower(),
        "hashed_password":hash_password(user.password),
        "is_active":True,
        "created_at":datetime.now(IST)
    }

    result = users.insert_one(new_user)

    return{
        "id": str(result.inserted_id),
        "full_name": new_user["full_name"],
        "email": new_user["email"],
        "is_active": new_user["is_active"],
        "created_at": new_user["created_at"]
    }

dummy_hash=hash_password("unused-login-password")

# Verify User Credentails

def authenticate_user(email:str, password:str):
    user=get_user_by_email(email)

    if not user:
        verify_password(password, dummy_hash)
        return None
    if not verify_password(password, user["hashed_password"]):
        return None
    
    if not user["is_active"]:
        return None
    
    return user

# Update User Full Name
def update_profile(user_id: str, full_name: str):
    user=users.find_one_and_update(
        {"_id":ObjectId(user_id), "is_active":True},
        {"$set":{"full_name":full_name}},
        projection={"hashed_password":0},
        return_document=ReturnDocument.AFTER
    )
    if user:
        user["id"]=str(user.pop("_id"))
    return user

# Change the User Password
def change_password(user_id: str, current_password: str, new_password: str):
    user=users.find_one({"_id":ObjectId(user_id), "is_active":True})

    if not user:
        return False
    if not verify_password(current_password, user["hashed_password"]):
        return False
    
    result=users.update_one({
        "_id":user["_id"],
        "hashed_password":user["hashed_password"],
        "is_active":True
    },
    {
        "$set":{"hashed_password":hash_password(new_password)},
        "$inc":{"token_version":1}
    })

    return result.modified_count == 1

# store the token ID after Logout
def revoke_token(jti: str, expires_at:datetime):
    revoked_tokens.update_one(
        {"jti":jti},
        {"$setOnInsert":{"expires-at":expires_at}},
        upsert=True
    )

# Check Weather Tokens has been Revoked
def is_token_revoked(jti: str):
    return revoked_tokens.find_one({"jti":jti}) is not None

# Resgiter as a Donor
def create_donor(user_id: str, data: DonorCreate):
    donor=jsonable_encoder(data)
    donor["user_id"]=ObjectId(user_id)
    donor["created_at"]=datetime.now(IST)

    result=donors.insert_one(donor)

    donor["id"]=str(result.inserted_id)
    donor["user_id"]=user_id
    donor.pop("_id", None)
    return donor

# get Donor Profile
def get_donor_by_user_id(user_id: str):
    donor =donors.find_one({"user_id":ObjectId(user_id)})

    if not donor:
        return None
    
    donor["id"]=str(donor.pop("_id"))
    donor["user_id"]=str(donor["user_id"])
    return donor

# Update Donor Availability
def update_donor_availability(user_id: str, is_available: bool):
    donor=donors.find_one_and_update(
        {"user_id":ObjectId(user_id)},
        {"$set":{"is_available":is_available}},
        return_document=ReturnDocument.AFTER
    )

    if not donor:
        return None
    donor["id"]=str(donor.pop("_id"))
    donor["user_id"]=str(donor["user_id"])
    return donor

# Update Donor Profile
def update_donor_profile(user_id: str, changes:dict):
    donor=donors.find_one_and_update(
        {"user_id":ObjectId(user_id)},
        {"$set":jsonable_encoder(changes)},
        return_document=ReturnDocument.AFTER
    )

    if not donor:
        return None
    
    donor["id"]=str(donor.pop("_id"))
    donor["user_id"]=str(donor["user_id"])

    return donor

# Search available donors
def search_donors(blood_group, state, district, page, limit):
    query = {
        "is_available": True,
        "share_contact": True
        }

    if blood_group:
        query["blood_group"] = blood_group

    if state:
        query["state"] = state

    if district:
        query["district"] = district

    results = []
    skip = (page - 1) * limit
    today = date.today()

    for donor in donors.find(query).sort("_id", 1):
        try:
            dob = date.fromisoformat(donor["date_of_birth"])
        except (KeyError, ValueError, TypeError):
            continue

        age = calculate_age(dob, today)

        if age < 18 or age > 65:
            continue

        if age > 60 and not donor.get("last_donation_date"):
            continue

        user = users.find_one(
            {"_id": donor["user_id"], "is_active": True},
            {"full_name": 1}
        )

        if not user:
            continue

        if skip:
            skip -= 1
            continue

        results.append({
            "full_name": user["full_name"],
            "blood_group": donor["blood_group"],
            "phone": donor["phone"],
            "state": donor["state"],
            "district": donor["district"]
        })

        if len(results) == limit:
            break

    return results

# Remove Donor Registartion

def delete_donor(user_id: str):
    result=donors.delete_one({
        "user_id":ObjectId(user_id)
    })
    return result.deleted_count == 1

# Create Blood Request
def create_blood_request(user_id: str, data:BloodRequestCreate):
    request=jsonable_encoder(data)
    request["user_id"]=ObjectId(user_id)
    request["status"]=RequestStatus.ACTIVE.value
    request["created_at"]=datetime.now(IST)

    result=blood_requests.insert_one(request)
    request["id"]=str(result.inserted_id)
    request["user_id"]=user_id
    request.pop("_id", None)

    return request

# Convert MongoDB ID into Strings
def format_blood_request(request):
    request["id"]=str(request.pop("_id"))

    if "user_id" in request:
        request["user_id"]=str(request["user_id"])
    
    return request

# get active blood Requests
def get_active_requests(page:int, limit:int, blood_group=None, state=None, district=None, urgency=None):
    today=datetime.now(IST).date().isoformat()
    query={"status":RequestStatus.ACTIVE.value,"required_date":{"$gte":today}}
    if blood_group:
        query["blood_group"]= blood_group.value
    if state:
        query["state"]=state
    if district:
        query["district"]=district
    if urgency:
        query["urgency"]=urgency.value
    requests=blood_requests.find(query,  {"patient_name":0, "phone":0, "user_id":0})
    requests=requests.sort("_id",-1)
    requests=requests.skip((page-1)*limit).limit(limit)
    return [format_blood_request(request) for request in requests]

# get User Blood Requests
def get_my_requests(user_id: str, page:int, limit:int):
    requests=blood_requests.find({
        "user_id":ObjectId(user_id)
    })

    requests=requests.sort("_id", -1)
    requests=requests.skip((page-1)*limit).limit(limit)
    
    return [format_blood_request(request) for request in requests]

# get individual Blood Request
def get_request_by_id(request_id: str, user_id: str):
    if not ObjectId.is_valid(request_id):
        return None
    request=blood_requests.find_one({"_id":ObjectId(request_id),
    "user_id":ObjectId(user_id)})

    if not request:
        return None
    return format_blood_request(request)

# Update Blood Request
def update_blood_request(request_id: str, user_id: str, changes: dict):
    if not ObjectId.is_valid(request_id):
        return None
    request=blood_requests.find_one_and_update(
        {
            "_id":ObjectId(request_id),
            "user_id":ObjectId(user_id),
            "status":RequestStatus.ACTIVE.value
        },
        {
            "$set": jsonable_encoder(changes)
        },
        return_document=ReturnDocument.AFTER
    )
    if not request:
        return None
    return format_blood_request(request)

# Mark Blood Request as fulfilled

def fulfill_blood_request(request_id: str, user_id: str):
    if not ObjectId.is_valid(request_id):
        return None
    request=blood_requests.find_one_and_update(
        {
            "_id": ObjectId(request_id),
            "user_id": ObjectId(user_id),
            "status": RequestStatus.ACTIVE.value
        },
        {
            "$set":{"status": RequestStatus.FULFILLED.value}
        },
        return_document=ReturnDocument.AFTER
    )

    if not request:
        return None
    return format_blood_request(request)

# Delete Blood Request
def delete_blood_request(request_id: str, user_id: str):
    if not ObjectId.is_valid(request_id):
        return False
    result=blood_requests.delete_one({
        "_id": ObjectId(request_id),
        "user_id": ObjectId(user_id),
        "status": RequestStatus.ACTIVE.value
    })
    return result.deleted_count == 1