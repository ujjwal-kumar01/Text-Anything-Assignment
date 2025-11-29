# Geofence Event Processing Service

A high-performance Node.js microservice designed to ingest real-time GPS telemetry, track vehicle states, and detect geofence transitions (Entry/Exit events).

## 🚀 Architecture

* **Runtime:** Node.js (ES Modules)
* **API Framework:** Express.js
* **Database:** MongoDB Atlas (Cloud)
* **Geometry Engine:** [Turf.js](https://turfjs.org/)
    * Engineering Decision: In-memory geospatial calculations are used instead of database queries (like `$geoIntersects`) to minimize latency and reduce load on the cloud database during high-frequency location updates.

## 🛠️ Setup & Installation

### Prerequisites
* Node.js (v14+)
* A MongoDB Atlas account and connection string.

### 1. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 2. Configuration (Environment Variables)
Create a .env file in the root directory. You must provide your MongoDB Atlas connection string.

#### Properties

```properties
PORT=3000
MONGO_URI="your uri"
``` 

### 3. Running the Service
Start the application:

```bash
npm run dev
```

The service will connect to the cloud database and start listening on port 3000.

## 📡 API Endpoints

**1. Update Location (POST /location)**

Ingests a GPS point and determines if the vehicle has crossed a zone boundary.

**Request Payload:**

```json
{
  "vehicleId": "taxi-001",
  "latitude": 37.7800,
  "longitude": -122.4150
}
```
**Success Response (Event Triggered):**

```json
{
  "status": "success",
  "vehicleId": "taxi-001",
  "currentZone": "downtown",
  "event": "Vehicle taxi-001 ENTERED downtown"
}
```
**Success Response (No Event):**

```json
{
  "status": "success",
  "vehicleId": "taxi-001",
  "currentZone": "downtown",
  "event": null
}
```

**2. Get Vehicle Status (GET /vehicle/:id)**

Returns the current zone, last known location, and timestamp from the database.

**Example Request: GET /vehicle/taxi-001**

**Response:**

```json
{
  "_id": "653a...",
  "vehicleId": "taxi-001",
  "currentZone": "downtown",
  "lastLatitude": 37.7800,
  "lastLongitude": -122.4150,
  "lastUpdated": "2023-10-27T10:00:00.000Z"
}
```

## 🏗️ Engineering Design & Judgment

### Cloud-Native Persistence**
* I selected MongoDB Atlas for persistence to ensure high availability and scalability. The service is stateless (except for the DB connection), allowing it to be easily containerized (Docker) and scaled horizontally behind a load balancer.

### Handling Boundary Conditions (Hysteresis)
GPS data often contains noise ("jitter"), which can cause a vehicle sitting on a boundary to flicker between "Inside" and "Outside".

* Solution: The service implements "Sticky Zones". When calculating the new zone, priority is given to the vehicle's previous zone. If the vehicle is geometrically on the boundary of its current zone, it remains "Inside" until it clearly exits.

### Security
* Environment Variables: Database credentials are never hardcoded. They are injected via dotenv, adhering to 12-Factor App methodology.

* Input Validation: All incoming payloads are validated for existence and type before processing to prevent runtime exceptions.

## 🔮 Future Improvements
Given more time, I would implement:

* Event Queue: Offload the processing logic to a message queue (RabbitMQ/Redis) to handle thousands of concurrent GPS pings without blocking the HTTP response.

* Debouncing: Require 3 consecutive GPS pings inside a new zone before triggering an "ENTER" event to filter out sporadic GPS noise.

* Dynamic Zones: Create a CRUD API to allow operations teams to add/edit geofences dynamically without restarting the server.