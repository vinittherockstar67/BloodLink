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