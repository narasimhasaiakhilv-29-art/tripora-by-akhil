# Tripora — AI Travel Planner

A responsive, colourful AI travel planner capstone project built with HTML, CSS, JavaScript, Node.js and Express. It can generate a sample itinerary without an API key and use Google Gemini when an API key is configured.

## Features
- Responsive travel-themed landing page
- Destination inspiration cards
- Trip form: destination, days, travelers, budget and interests
- Day-by-day itinerary generation
- Estimated budget breakdown and travel tips
- Gemini AI integration (optional)
- Local browser storage for recently generated plans
- Print / save itinerary using the browser print dialog

## Requirements
- Node.js 18 or newer
- npm
- Optional: Google Gemini API key from https://aistudio.google.com/

## Run locally
1. Extract the project ZIP.
2. Open the project folder in VS Code.
3. Open a terminal in that folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Optional AI setup: copy `.env.example` to `.env` and paste your Gemini API key after `GEMINI_API_KEY=`.
6. Start the website:

   ```bash
   npm start
   ```

7. Open **http://localhost:3000** in your browser.

Without a Gemini key, the planner still works using its built-in sample itinerary generator. With a valid key, the server asks Gemini to create the itinerary. The key stays on the server and is not exposed in browser JavaScript.

## Project structure

```text
tripora-ai-travel-planner/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## API
### `POST /api/plan`
Example request:

```json
{
  "destination": "Goa",
  "days": 3,
  "travelers": 2,
  "budget": 15000,
  "currency": "INR",
  "interests": ["Adventure", "Food", "Nature"]
}
```

Returns a JSON itinerary with a summary, day-wise activities, budget breakdown and tips.

### `GET /api/destinations`
Returns the built-in destination inspiration data.

## Notes for your capstone presentation
- Explain the frontend (HTML, CSS and JavaScript) and backend (Node.js + Express).
- Explain that the planner sends trip preferences to `/api/plan`.
- Explain that Gemini is optional; a fallback generator keeps the project usable without an API key.
- Budget figures and itinerary ideas are estimates, not live hotel, ticket or transport quotes.
- Destination images are loaded from Unsplash and require an internet connection.
