
# Blood Link

Finding a blood donor during an emergency can be difficult. I built Blood Link to help people to find available donors in their area and give donors a way to find people who need blood.

# Testing Credentials:
1. Username: developer@example.com
    Password: Developer@1234$
2.  Username: goppa1@example.com
    Password: Developer@1234$
         
## Features

### As a user:
- Create an account and log in.
- View and update Personal details.
- Change my Password.
- Log out.

### As a donor:
- Register as a Blood Donor.
- Update my Donor Profile.
- Manage my availability.
- Control whether my Contact details are shared.
- Browse active Blood Requests.
- Delete my Donor Profile.

### When I need blood:
- Search for donors by blood group, state and district.
- Contact available donors directly.
- Create a blood request.
- Set the urgency and required date.
- Edit or delete an active request.
- Mark a request as fulfilled.

### Dashboard:
I kept the main features together on the dashboard so users can manage their profiles, find donors and create blood requests from one place.

![alt text](<frontend/assets/Screenshots/Dashboard 1.png>)

### Find Blood Donors:
Users can search by blood group and narrow down the results by selecting a state and district.

![alt text](<frontend/assets/Screenshots/Find Donors 1.png>)

### Create Blood Request:
Users can enter the patient details, hospital, blood group, required units, location, date and urgency.

![alt text](<frontend/assets/Screenshots/Blood Requests 1.png>)

### Active Blood Requests:
Donors can browse active requests and filter them by blood group, urgency and location. Patient names and contact numbers are excluded from these results.

![alt text](<frontend/assets/Screenshots/Active Blood Requests 1.png>)

## Technologies Used and Purpose

 Technology                                 Purpose 

HTML, CSS, JavaScrpt        Page Structure, Styling, User Interactions and API Integration. 
Python, FastAPI             Backend Development, REST AIs 
MongoDB                                      Database 
PyMongo                                 Database Operations 
Pydantic                                    Data Validation
JWT                                       Authentication 
Bcrypt                                     Password Hashing
Swagger UI                                  API Testg
Git and Gihub                            Version Control

## How to run it locally

### Prerequisites
- Python 3.11 +
- MongoDB
- Git
- VS Code or any preferred code editor

The following commands are for Windows Command Prompt.

### 1. Clone the repository:

git clone https://github.com/vinittherockstar67/BloodLink.git
cd BloodLink


### 2. Set up the Backend:

cd backend
python -m venv venv // for creating a Virtual Enviornment
.\venv\Scripts\activate.bat // to activate the environment

### 3. Create a .env file inside the backend folder:

DATABASE_URL = mongodb://localhost:27017
DB_NAME = bloodlink
SECRET_KEY = replace_with_your_generated_secret_key
ALGORITHM = HS256
ACCESS_TOKEN_EXPIRE_MINUTES = 30
FRONTEND_ORIGINS = http://localhost:5500, http://127.0.0.1:5500

// Generate a Secret Key Using Below Command:
python -c "import secrets; print(secrets.token_hex(32))"

### 4. For Start the Backend:

python -m uvicorn main:app --reload

For Backend url: http://localhost:8000/

For API Documentation: http://localhost:8000/docs

### 5. For Start the Frontend:

cd frontend
python -m http.server 5500 --bind 127.0.0.1

For frontend url: http://localhost:5500

## How I tested it

I used Swagger UI to test the backend APIs and browser developer tools to check the frontend.

Some of the scenarios I tested include:

- Registering and logging in.
- Searching for donors using different filters.
- Creating and updating blood requests.
- Marking requests as fulfilled.
- Handling expired authentication tokens.
- Checking layouts on different screen sizes.

## Things that could be better

### Donor availability:
Donors update their availability manually. Someone who appears available might already be unavailable if they haven't updated their profile.

### Location-based search:
I currently use states and districts to filter donors. The application doesn't calculate the actual distance between a donor and a hospital.

### Request notifications:
Donors need to visit the active requests page to check for new requests. I haven't implemented automatic email or SMS notifications.

### Contacting donors:
The Call Donor button opens the device's dialer. The application doesn't track whether the call was answered or a donation was completed.

# Credits
- Logo Link: pngmart.com/image/488965 
- Landing page Image: https://cdn.vectorstock.com/i/500p/85/76/blood-donation-lifesaving-and-hospital-assistance-vector-40078576.jpg.

# AI Assistance
- Used AI to convert State and District web search data into Json format file.
- Used AI for testing and debugging.
- I learned how to deploy this project on Vercel with the help of ChatGPT.