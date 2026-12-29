from pydantic import BaseModel, EmailStr, Field, root_validator, validator, StrictBool
from datetime import datetime, date
from enums import BloodGroup, Gender, Urgency, RequestStatus
from locations import locations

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

def calculate_age(dob: date, on_date:date):
    age=on_date.year - dob.year
    if (on_date.month, on_date.day)<(dob.month, dob.day):
        age-=1
    return age

class DonorCreate(BaseModel):
    blood_group: BloodGroup
    gender:Gender
    date_of_birth:date
    phone: str=Field(regex=r"^[6-9][0-9]{9}$")
    state:str
    district:str
    last_donation_date: date | None = None
    is_available: bool = True
    share_contact: bool = False

    @validator("date_of_birth")
    def validate_dob(cls, value):
        if value >= date.today():
            raise ValueError("Invalid date of birth")
        return value
    @root_validator(skip_on_failure=True)
    def validate_donor(cls, values):
        state=values["state"]
        district=values["district"]
        donation_date=values["last_donation_date"]

        if state not in locations:
            raise ValueError("Invalid State")
        
        if district not in locations[state]:
            raise ValueError("Invalid District from the Selcted State")
        
        if donation_date:
            if donation_date>date.today():
                raise ValueError("Donation Date Cannot be in Future")
            if donation_date <=values["date_of_birth"]:
                raise ValueError("Invalid Donation Date")
        return values

class DonorRegistartion(DonorCreate):
    @root_validator(skip_on_failure=True)
    def validate_age(cls, values):
        dob=values["date_of_birth"]
        donation_date=values["last_donation_date"]
        age=calculate_age(dob, date.today())

        if age<18 or age>65:
            raise ValueError("Donor age must be between 18 and 65 Years")
        
        if donation_date and calculate_age(dob, donation_date)<18:
            raise ValueError("Invalid last donation date for donor age")
        
        return values

class DonorResponse(DonorCreate):
    id: str
    user_id:str
    created_at:datetime

class Config:
    anystr_strip_whitespace=True
    extra="forbid"

class DonorAvailability(BaseModel):
    is_available: StrictBool

    class Config:
        extra="forbid"

class DonorUpdate(BaseModel):
    phone: str | None = Field(default=None, regex=r"^[6-9][0-9]{9}$")
    state: str | None = None
    district: str | None = None
    last_donation_date: date | None = None
    share_contact: bool | None = None

    @root_validator(pre=True)
    def validate_update(cls, values):
        if not values:
            raise ValueError("Provide at least one Field to Update")
        
        for field in ("phone", "state", "district"):
            if field in values and values[field] is None:
                raise ValueError(f"{field} Cannot be Null")
            return values
        
        class Config:
            anystr_strip_whitespace=True
            extra="forbid"

class DonorSearchResponse(BaseModel):
    full_name: str
    blood_group: BloodGroup
    phone: str
    state: str
    district: str

class BloodRequestBase(BaseModel):
    patient_name: str = Field(min_length=2, max_length=100)
    blood_group: BloodGroup
    units_required: int = Field(gt=0)
    hospital_name: str = Field(min_length=3, max_length=150)
    phone: str = Field(regex=r"^[6-9][0-9]{9}$")
    state: str
    district: str
    required_date: date
    urgency: Urgency

    class Config:
        anystr_strip_whitespace = True
        extra = "forbid"


class BloodRequestCreate(BloodRequestBase):

    @validator("required_date")
    def validate_required_date(cls, value):
        if value < date.today():
            raise ValueError("Required date cannot be in the past")
        return value

    @root_validator(skip_on_failure=True)
    def validate_location(cls, values):
        state = values["state"]
        district = values["district"]

        if state not in locations:
            raise ValueError("Invalid state")

        if district not in locations[state]:
            raise ValueError("Invalid district for selected state")

        return values


class BloodRequestResponse(BloodRequestBase):
    id: str
    user_id: str
    status: RequestStatus
    created_at: datetime

class BloodRequestSummary(BaseModel):
    id:str
    blood_group: BloodGroup
    units_required: int
    hospital_name: str
    state: str
    district: str
    required_date: date
    urgency: Urgency
    status: RequestStatus

class BloodRequestUpdate (BaseModel):
    patient_name: str | None=Field(None, min_length=2, max_length=100)
    blood_group:BloodGroup | None = None
    units_required:int | None = Field(None, gt=0)
    hospital_name: str | None = Field(None, min_length=3, max_length=150)
    phone: str | None = Field(None, regex=r"^[6-9][0-9]{9}$")
    state: str | None = None
    district: str | None = None
    required_date: date | None = None
    urgency:Urgency | None = None

    @root_validator(pre=True)
    def validate_update(cls, values):
        if not values:
            raise ValueError("Profile atleast One Field to update")
        
        if None in values.values():
            raise ValueError("Fields cannot be null")
        return values
    
    class Config:
        anystr_strip_whitespace=True
        extra="forbid"