import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

client= MongoClient(os.environ["DATABASE_URL"])
db=client[os.environ["DB_NAME"]]

users=db["users"]
users.create_index("email", unique=True)

# Store Logged-out Token ID until Expire
revoked_tokens=db['revoked_tokens']
revoked_tokens.create_index("jti",unique=True)
revoked_tokens.create_index("expires_at",expireAfterSeconds=0)

# Donors Collection
donors=db['donors']

# Prevent Duplicate Donor Registrations
donors.create_index("user_id", unique=True)

# Search donors by blood Group and Location
donors.create_index([
    ("blood_group",1),
    ("state",1),
    ("district",1),
    ("is_available",1)
])

# Blood requests collection
blood_requests = db["blood_requests"]

blood_requests.create_index("user_id")

blood_requests.create_index([
    ("status", 1),
    ("blood_group", 1),
    ("state", 1),
    ("district", 1)
])