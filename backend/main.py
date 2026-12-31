from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import os
from dotenv import load_dotenv
from pymongo.errors import DuplicateKeyError
from schemas import UserCreate, UserResponse, UserLogin, Token, UserUpdate, ChangePassword, DonorCreate, DonorResponse, DonorAvailability, DonorUpdate, DonorRegistartion, calculate_age, DonorSearchResponse, BloodRequestCreate, BloodRequestResponse, BloodRequestSummary, BloodRequestUpdate
from crud import create_user, authenticate_user, get_user_by_id, update_profile, change_password, revoke_token, is_token_revoked, create_donor, get_donor_by_user_id, update_donor_availability, update_donor_profile, search_donors, delete_donor, create_blood_request, get_active_requests, get_my_requests, get_request_by_id, update_blood_request, fulfill_blood_request, delete_blood_request
from auth import create_access_token, verify_access_token
from datetime import datetime, timezone, date
from locations import locations
from pydantic import ValidationError
from enums import BloodGroup, RequestStatus, BloodGroup, Urgency

# Initaial Point of FastAPI app
app=FastAPI(
    title=os.getenv("APP_NAME", "Blood Link"),
    description="API for Blood link Application",
    version=os.getenv("APP_VERSION", "1.0.0")
)

origins=[
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS","").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Authorization","Content-Type"]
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
    
    token=create_access_token(str(account["_id"]), account.get("token_version",0))
    return {
        "access_token":token,
        "token_type":"bearer"
    }

# Check Weather the access token is Valid
def get_token_data(credentials:HTTPAuthorizationCredentials=Depends(security)):
    error=HTTPException(status_code=401,detail="Please Login Again", headers={"WWW-Authenticate":"Bearer"})

    if not credentials:
        raise error
    payload=verify_access_token(credentials.credentials)

    if not payload or is_token_revoked(payload["jti"]):
        raise error
    return payload

# Get the status of Logged In User
def get_current_user(payload=Depends(get_token_data)):
    user=get_user_by_id(payload["sub"])

    if not user or not user["is_active"]:
        raise HTTPException(401, "Please Login Again")
    
    if payload.get("token_version")!= user.get("token_version",0):
        raise HTTPException(401, "Password Changed, Please Login Again")
    
    user["id"]=str(user.pop("_id"))
    
    return user

# User Profile
@app.get("/users/me", response_model=UserResponse)
def get_profile(user=Depends(get_current_user)):
    return user

# Update User Profile
@app.patch("/users/me", response_model=UserResponse)
def edit_profile(data: UserUpdate, user=Depends(get_current_user)):
    updated_user=update_profile(user["id"],data.full_name)

    if not updated_user:
        raise HTTPException(404, "User not Found")
    return updated_user

# Change User Password
@app.patch("/users/me/password")
def update_password(data:ChangePassword, user=Depends(get_current_user)):
    updated=change_password(user["id"],
    data.current_password,
    data.new_password)
    
    if not updated:
        raise HTTPException(400, "Unable to Chnage Password, Check your Current Password.")
    
    return {"message":"Password Changed Succesfully"}

# User Logout
@app.post("/logout")
def logout(payload=Depends(get_token_data)):
    expires_at=datetime.fromtimestamp(payload["exp"], timezone.utc)

    revoke_token(payload["jti"], expires_at)
    return {"Message":"Logged out Successfully."}

# Get all States
@app.get("/states", response_model=list[str])
def get_states():
    return sorted(locations)

# Get all Districts by State
@app.get("/districts/{state}", response_model=list[str])
def get_districts(state:str):
    districts=locations.get(state.strip())

    if districts is None:
        raise HTTPException(404, "State not Found")
    
    return sorted(districts)

# Donor Registration
@app.post("/donors", response_model=DonorResponse, status_code=201)
def register_donor(data: DonorRegistartion, user=Depends(get_current_user)):
    try:
        return create_donor(user["id"],data)
    
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="You are already Registrated as a Donor")

# Get Donor Profile
@app.get("/donors/me", response_model=DonorResponse)
def get_donor_profile(user=Depends(get_current_user)):
    donor=get_donor_by_user_id(user["id"])

    if not donor:
        raise HTTPException(404, "Donor Profile not Found")
    return donor

# Update Donor Availability
@app.patch("/donors/me/availability", response_model=DonorResponse)
def change_availability(data: DonorAvailability, user=Depends(get_current_user)):
    donor=get_donor_by_user_id(user["id"])

    if not donor:
        raise HTTPException(404, "Donor Profile not Found")

    if data.is_available: 
        dob=date.fromisoformat(donor["date_of_birth"])
        age=calculate_age(dob, date.today())
        if age<18 or age>65:
            raise HTTPException(400, "Donor does not meet the Age Requirements")
    
    updated_donor=update_donor_availability(user["id"], data.is_available)
    if not updated_donor:
        raise HTTPException(404, "Donor Profile not Found")
    return updated_donor

# Update Donor Profile
@app.patch("/donors/me", response_model=DonorResponse)
def edit_donor_profile(data: DonorUpdate, user=Depends(get_current_user)):
    donor=get_donor_by_user_id(user["id"])

    if not donor: 
        raise HTTPException(404, "Donor Profile not Found")
    changes=data.dict(exclude_unset=True)
    profile={
        field: donor[field]
        for field in DonorCreate.__fields__
        if field in donor
    }
    
    profile.update(changes)

    try:
        DonorCreate(**profile)
    except ValidationError as error:
        raise HTTPException(422,detail=error.errors())
    
    updated_donor=update_donor_profile(user["id"], changes)

    if not updated_donor:
        raise HTTPException(404, "Donor Profile not Found")
    
    return updated_donor

# Search available donors
@app.get("/donors", response_model=list[DonorSearchResponse])
def find_donors(
    blood_group: BloodGroup | None = None,
    state: str | None = None,
    district: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=50),
    user=Depends(get_current_user)
):
    if state and state not in locations:
        raise HTTPException(400, "Invalid state")

    if district and not state:
        raise HTTPException(400, "Please select a state")

    if district and district not in locations[state]:
        raise HTTPException(400, "Invalid district")

    return search_donors(
        blood_group,
        state,
        district,
        page,
        limit
    )

# Donor De-Registration
@app.delete("/donors/me")
def remove_donor(user=Depends(get_current_user)):
    deleted=delete_donor(user["id"])

    if not deleted:
        raise HTTPException(404, "Donor Profile not Found")
    
    return {"Message":"Donor Registration Removed Successfully."}

# create Blood Request
@app.post("/blood-requests", response_model=BloodRequestResponse, status_code=201)
def request_blood(data: BloodRequestCreate, user=Depends(get_current_user)):
    return create_blood_request(user["id"], data)

# Get active Blood Requests
@app.get("/blood-requests",response_model=list[BloodRequestSummary])
def list_blood_requests(blood_group:BloodGroup | None = None,
state: str | None = None,
district: str | None = None,
urgency: Urgency | None = None,
page: int=Query(1, ge=1),
limit: int = Query(10, ge=1, le=50),
user=Depends(get_current_user)):

    if state and state not in locations:
        raise HTTPException(400, "Invalid State")
    if district and not state:
        raise HTTPException(400, "Please Select a State")
    if district and district not in locations[state]:
        raise HTTPException(400, "Invalid District for Selected State")
    return get_active_requests(page, limit, blood_group, state, district, urgency)

# get User Blood Requests
@app.get("/blood-requests/me", response_model=list[BloodRequestResponse])
def my_blood_requests(
    page:int=Query(1, ge=1),
    limit:int=Query(10, ge=1, le=50),
    user=Depends(get_current_user)):
    
    return get_my_requests(user["id"], page, limit)

# get Individual Blood Request
@app.get("/blood-requests/{request_id}", response_model=BloodRequestResponse)
def view_blood_request(request_id:str, user=Depends(get_current_user)):
    request=get_request_by_id(request_id,user["id"])

    if not request:
        raise HTTPException(404, "Blood Request not Found")
    return request

# Update blood Request
@app.patch("/blood-requests/{request_id}", response_model=BloodRequestResponse)
def edit_blood_request(request_id: str, data: BloodRequestUpdate, user=Depends(get_current_user)):
    request=get_request_by_id(request_id,user["id"])
    if not request:
        raise HTTPException(404, "Blood Request not Found")
    if request["status"]!=RequestStatus.ACTIVE.value:
        raise HTTPException(400, "Only active requests can be updated.")
    changes=data.dict(exclude_unset=True)
    details={
        field:request[field]
        for field in BloodRequestCreate.__fields__
    }
    details.update(changes)

    try:
        BloodRequestCreate(**details)
    except ValidationError as error:
        raise HTTPException(422, detail=error.errors())
    
    updated_request=update_blood_request(request_id, user["id"], changes)
    if not updated_request:
        raise HTTPException(409, "Request is no longer Avaliable for editing")
    return updated_request

@app.patch("/blood-requests/{request_id}/fulfill", response_model=BloodRequestResponse)
def fulfill_request(request_id: str, user=Depends(get_current_user)):
    request=get_request_by_id(request_id, user["id"])
    if not request:
        raise HTTPException(404, "Blood Request not Found")
    if request["status"]!=RequestStatus.ACTIVE.value:
        raise HTTPException(400, "Request is no Longer Active")
    updated_request=fulfill_blood_request(request_id, user["id"])

    if not updated_request:
        raise HTTPException(409, "Request status has Changed")
    return updated_request

# Delete Blood Request
@app.delete("/blood-requests/{request_id}")
def remove_blood_request(request_id: str, user=Depends(get_current_user)):
    request=get_request_by_id(request_id, user["id"])
    if not request:
        raise HTTPException(404, "Blood Request not Found")
    if request["status"]!=RequestStatus.ACTIVE.value:
        raise HTTPException(400, "Only active requests can be deleted")
    
    deleted=delete_blood_request(request_id, user["id"])
    
    if not deleted:
        raise HTTPException(409, "Unable to delete Blood Request")
    return {"Message": "Blood Request Deleted Successfully."}