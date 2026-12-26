from enum import Enum

class BloodGroup(str, Enum):
    A_POSITIVE="A+"
    A_NEGATIVE="A-"
    B_POSITIVE="B+"
    B_NEGATIVE="B-"
    AB_POSITIVE="AB+"
    AB_NEGATIVE="AB-"
    O_POSITIVE="O+"
    O_NEGATIVE="O-"

class Gender(str, Enum):
    MALE="Male"
    FEMALE="Female"
    OTHER="Other"

class Urgency(str, Enum):
    NORMAL="Normal"
    URGENT="Urgent"
    CRITICAL="Critical"

class RequestStatus(str, Enum):
    ACTIVE="Active"
    FULFILLED="Fulfilled"
    CANCELLED="Cancelled"