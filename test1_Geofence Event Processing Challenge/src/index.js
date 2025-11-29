import express from 'express';
import mongoose from 'mongoose';
import Vehicle from './models/vehicle.js'; // Remember the .js extension!
import { getZoneForPoint } from './services/geofence.js';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(express.json());

// --- Routes ---

// Requirement: Accept location events 
app.post('/location', async (req, res) => {
  try {
    const { vehicleId, latitude, longitude } = req.body;

    if (!vehicleId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // --- CHANGE STARTS HERE ---

    // 1. Fetch Previous State FIRST (We need this to decide stickiness)
    let vehicle = await Vehicle.findOne({ vehicleId });
    const oldZone = vehicle ? vehicle.currentZone : null;

    // 2. Determine New Zone (Pass oldZone to make it "sticky")
    const newZone = getZoneForPoint(latitude, longitude, oldZone);

    // --- CHANGE ENDS HERE ---

    // ... The rest of your logic stays exactly the same ...
    
    let eventDetected = null;
    
    // 3. Detect Transition
    if (newZone !== oldZone) {
      if (oldZone && !newZone) {
        eventDetected = `Vehicle ${vehicleId} EXITED ${oldZone}`;
      } else if (!oldZone && newZone) {
        eventDetected = `Vehicle ${vehicleId} ENTERED ${newZone}`;
      } else if (oldZone && newZone) {
        eventDetected = `Vehicle ${vehicleId} EXITED ${oldZone} and ENTERED ${newZone}`;
      }
      
      if (eventDetected) {
        console.log(`[EVENT] ${new Date().toISOString()}: ${eventDetected}`);
      }
    }

    // 4. Update Database
    if (!vehicle) {
      vehicle = new Vehicle({ vehicleId });
    }
    vehicle.currentZone = newZone;
    vehicle.lastLatitude = latitude;
    vehicle.lastLongitude = longitude;
    vehicle.lastUpdated = new Date();
    
    await vehicle.save();

    return res.json({ 
      status: "success", 
      vehicleId, 
      currentZone: newZone, 
      event: eventDetected 
    });

  } catch (error) {
    console.error("Error processing location:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Requirement: Query current zone status 
app.get('/vehicle/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findOne({ vehicleId: req.params.id });
    if (!vehicle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ error: "Database error" });
  }
});

// --- Server Startup ---

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI ;
const DB_NAME = 'geofence_service';

const startServer = async () => {
  try {
    await mongoose.connect(`${process.env.MONGO_URI}/${DB_NAME}`);
    console.log('Connected to MongoDB');
    
    app.listen(PORT, () => {
      console.log(`Geofence Service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();