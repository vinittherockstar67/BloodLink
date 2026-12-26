import json
from pathlib import Path

file_path=Path(__file__).resolve().parent /"data"/"locations.json"

with open(file_path, encoding="utf-8") as file:
    locations=json.load(file)