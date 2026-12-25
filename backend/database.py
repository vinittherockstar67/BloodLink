import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

client= MongoClient(os.environ["DATABASE_URL"])
db=client[os.environ["DB_NAME"]]