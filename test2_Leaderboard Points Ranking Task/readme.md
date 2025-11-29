# Race Leaderboard Service

A specialized Node.js REST API designed to parse complex race result spreadsheets (`.xlsx`) and generate a strict, rule-compliant driver leaderboard.

## 🚀 Key Features

* **Robust Excel Parsing:** Uses `SheetJS` (`xlsx`) to handle binary Excel files and accurately map data despite non-standard formatting (double headers).
* **Advanced Tie-Breaking:** Implements a multi-stage sorting algorithm:
    1.  **Total Points** (Descending)
    2.  **Budget Efficiency** (Ascending)
    3.  **Countback System** (Comparing individual race results)
    4.  **Alphabetical Fallback**
* **Data Sanitation:** Automatically filters out spreadsheet artifacts like "Footer Summaries" and "Ghost Tables."

## 🛠️ Setup & Installation

### Prerequisites
* Node.js (v14+)
* An Excel file named `leaderboard.xlsx` placed in the `data/` folder.

### 1. Installation
* Clone the repository and install dependencies:
* npm install

### 2.File Placement
Ensure your data file is located at:
```
leaderboard-service/data/leaderboard.xlsx
```

### 3. Running the Service
Start the API:

```
npm run dev
```

The service will run on http://localhost:4000.

## 📡 API Documentation
### Get Leaderboard

Returns the full ranked list of drivers.

* **Endpoint:** GET -http://localhost:4000/leaderboard
* **Method:** GET
* **Response Parameters:**

    1. `rank:` Final calculated position.

    2. `driverId:` Name of the driver/team.

    3. `score:` Total accumulated points.

    4. `spent:` Budget used (secondary tie-breaker).

    5. `isTied:` Boolean flag indicating if the driver is tied even after the countback system.

### Example Response:

```
{
  "status": "success",
  "total_drivers": 25,
  "data": [
    {
      "rank": 1,
      "driverId": "Team Overbudget",
      "score": 1080,
      "spent": 132,
      "isTied": false
    },
    {
      "rank": 2,
      "driverId": "GSR Racing",
      "score": 1060,
      "spent": 135.32,
      "isTied": false
    }
  ]
}
```

## 🏗️ Engineering Design & Judgment

### 1. Robust Data Ingestion Strategy

  The source data provided (leaderboard.xlsx) contained significant structural irregularities that required a custom parsing strategy:

  * **Double Headers:** The file contained a meta-header row (R01, R02...) above the actual column definitions. I configured the parser to target the specific row indices containing relevant data, bypassing the noise.

  * **Spreadsheet Artifacts:** The file contained a second "Budget Table" stacked vertically below the main table. I implemented a strict Stop Condition that halts parsing upon detecting footer rows ("Points Totals"), preventing the ingestion of duplicate "ghost" drivers.


### 2. Tie-Breaking Implementation (Countback)

  Standard sorting (score DESC) was insufficient for this use case. I implemented a Formula 1-style Countback System:

  * **Primary Sort:** Higher Total Score wins.

  * **Secondary Sort:** Lower Budget Spent wins (Efficiency metric).

  * **Tertiary Sort (Countback):** If Score and Budget are identical, the system compares the drivers' individual race results column-by-column (highest individual finish wins).

  * **Quaternary Sort:** Alphabetical order is used as a final fallback, with an isTied flag sent to the frontend for visual highlighting.

### 3. Library Choice: SheetJS vs. CSV-Parser

  I selected xlsx (SheetJS) over standard CSV parsers because the input file was a binary Excel file (.xlsx). Standard text parsers would fail to read the binary encoding or misinterpret internal delimiters, leading to data corruption.

## 🔮 Future Improvements

Given more time, I would implement the following engineering enhancements:

### 1. High-Performance Caching (Redis)
Currently, the service performs the sorting logic (including the complex O(N*M) countback comparison) in-memory.
* **Improvement:** I would implement **Redis Sorted Sets (ZSET)**. Redis is optimized for leaderboards. We could store the score as the primary key and the "Spent" value as a secondary score, allowing for O(log(N)) retrieval of ranks, which is significantly faster than array sorting for millions of users.

### 2. Database Migration (PostgreSQL)
* **Critique:** Relying on a static `.xlsx` file is not scalable or ACID-compliant.
* **Improvement:** I would migrate the persistence layer to a relational database like **PostgreSQL**. This would allow for:
    * **Indexing:** Faster queries on specific columns (e.g., `SELECT * FROM drivers WHERE score > 1000`).
    * **Historical Data:** Creating a separate table to track rank changes over time (e.g., "Trending Up/Down" indicators).

### 3. Real-Time Updates (WebSockets)
* **Critique:** Clients currently have to poll the `GET /leaderboard` endpoint to see changes.
* **Improvement:** I would implement **Socket.io** to push real-time updates to the frontend whenever the source data is updated. This creates a live, reactive experience for users watching the race.

### 4. File Streaming & Worker Threads
* **Critique:** Parsing a large Excel file (e.g., 50MB+) blocks the main Node.js event loop.
* **Improvement:** I would move the file parsing logic to a **Node.js Worker Thread**. This ensures that the HTTP API remains responsive to health checks and other requests while the heavy data processing happens in a parallel thread.