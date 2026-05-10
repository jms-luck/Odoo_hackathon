# 🌍 Traveloop AI
## Intelligent Cloud-Based Personalized Travel Planner using Microsoft Azure

Traveloop AI is a smart AI-powered travel planning platform that helps users create personalized multi-city itineraries, estimate budgets, discover destinations, collaborate with friends, and manage trips efficiently using Microsoft Azure Cloud Services.

The platform combines:
- Artificial Intelligence
- Cloud Computing
- Real-Time Collaboration
- Budget Analytics
- Voice Assistance
- OCR-based Travel Document Scanning
- Smart Recommendations

---

# ✅ Executable Step-by-Step Flow (Current Workspace)

Follow these exact steps to run the scaffolded Traveloop AI project.

## 1. Verify structure

Expected folders:
- `frontend`
- `backend`
- `docs`
- `infra`

Expected root files:
- `.env.example`
- `README.md`
- `execution.md`

## 2. Configure environment variables

Create `.env` in the project root by copying `.env.example`.

Fill required values (at minimum):
- `PORT=4000`
- `VITE_API_BASE_URL=http://localhost:4000`

Keep Azure keys empty for now if you are testing local placeholder behavior.

## 3. Install backend dependencies

```powershell
cd backend
npm install
```

## 4. Install frontend dependencies

```powershell
cd ../frontend
npm install
```

## 5. Run backend

```powershell
cd ../backend
npm run dev
```

Backend URL:
- `http://localhost:4000`

Health check:
- `GET http://localhost:4000/health`

## 6. Run frontend (new terminal)

```powershell
cd frontend
npm run dev
```

Open the URL shown by Vite (commonly `http://localhost:5173`).

## 7. Test itinerary generation

From the UI:
- Enter destination and number of days
- Click **Generate Itinerary**

Or via API:

```powershell
curl -Method POST http://localhost:4000/api/travel/itinerary ^
    -Headers @{"Content-Type"="application/json"} ^
    -Body '{"destination":"Paris","days":3}'
```

Expected behavior:
- Receives a mock itinerary response from backend placeholder AI service.

## 8. Next implementation sequence

Implement these modules in order:
1. Authentication and user profiles
2. Trip CRUD + multi-city itinerary persistence
3. Azure OpenAI integration in backend AI service
4. Budget prediction endpoint and model wiring
5. OCR extraction flow using Document Intelligence
6. Voice flow using Azure Speech
7. Real-time collaboration using SignalR
8. Azure deployment templates and CI/CD

## 9. Deployment readiness checklist

- Environment variables set for all Azure services
- Backend and frontend build without errors
- API contract documented (`docs/api.md`)
- Health endpoint and logging enabled
- Secrets managed securely (do not hardcode)

---

# 📌 Table of Contents

1. Project Overview
2. Problem Statement
3. Objectives
4. Key Features
5. Extra AI Features
6. System Architecture
7. Azure Services Used
8. Detailed Flow of Execution
9. Complete User Journey
10. Database Design
11. API Workflow
12. Frontend Workflow
13. Backend Workflow
14. AI Workflow
15. Real-Time Collaboration Workflow
16. OCR Workflow
17. Budget Prediction Workflow
18. Folder Structure
19. Installation Steps
20. Environment Variables
21. Running the Project
22. Deployment Flow
23. Security Features
24. Future Enhancements
25. Conclusion

---

# 🌟 Project Overview

Traveloop AI helps users:
- Create personalized trips
- Plan multi-city itineraries
- Manage travel budgets
- Search destinations and activities
- Share trips publicly
- Collaborate with friends
- Receive AI-generated travel recommendations

The platform is designed using a scalable cloud-native architecture powered by Microsoft Azure.

---

# ❗ Problem Statement

Travel planning is often:
- Time-consuming
- Disorganized
- Difficult to manage
- Expensive without proper budgeting

Users struggle with:
- Managing multiple destinations
- Budget estimation
- Activity planning
- Travel coordination
- Packing management

Traveloop AI solves these challenges by providing an intelligent all-in-one travel ecosystem.

---

# 🎯 Objectives

The primary objectives are:
- Simplify travel planning
- Automate itinerary generation
- Improve travel budgeting
- Enable collaborative trip planning
- Provide real-time travel assistance
- Build a scalable cloud application

---

# 🚀 Core Features

## User Features
- User Authentication
- Dashboard
- Create Trip
- Multi-City Itinerary Builder
- Activity Search
- City Search
- Budget Estimation
- Packing Checklist
- Trip Notes & Journal
- Public Itinerary Sharing
- User Profile Management

---

# ☁️ Azure AI Features

## 🤖 AI Travel Assistant
Generate:
- Full itineraries
- Budget plans
- Activity recommendations

Using:
- Azure OpenAI Service

---

## 🧾 OCR Ticket Scanner
Extract:
- Flight details
- Hotel reservations
- Dates

Using:
- Azure AI Document Intelligence

---

## 🎤 Voice Assistant
Supports:
- Speech-to-text
- Voice-based planning

Using:
- Azure Speech Services

---

## 🧠 Smart Budget Prediction
Predict:
- Hotel expenses
- Food costs
- Transport costs

Using:
- Azure Machine Learning

---

## 🔄 Real-Time Collaboration
Allows:
- Live itinerary editing
- Shared planning

Using:
- Azure SignalR Service

---

# 🏗️ Complete System Architecture

```text
                    ┌────────────────────┐
                    │     Frontend UI    │
                    │ React / Next.js    │
                    └─────────┬──────────┘
                              │
                              ▼
                    ┌────────────────────┐
                    │    Backend API     │
                    │ Node.js / FastAPI  │
                    └─────────┬──────────┘
                              │
 ┌──────────────────────────────────────────────────┐
 │                  Azure Cloud                     │
 ├──────────────────────────────────────────────────┤
 │ Azure OpenAI                                     │
 │ Azure SQL Database                               │
 │ Azure Blob Storage                               │
 │ Azure Maps                                       │
 │ Azure Speech Services                            │
 │ Azure AI Document Intelligence                   │
 │ Azure Machine Learning                           │
 │ Azure SignalR Service                            │
 │ Azure App Services                               │
 └──────────────────────────────────────────────────┘