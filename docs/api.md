# API Endpoints

## Health
- `GET /health`

## Generate Itinerary
- `POST /api/travel/itinerary`
- Request JSON:
  - `destination`: string
  - `days`: number
  - `budgetLevel`: string (optional)
- Response JSON:
  - `destination`
  - `days`
  - `budgetLevel`
  - `itinerary[]`
