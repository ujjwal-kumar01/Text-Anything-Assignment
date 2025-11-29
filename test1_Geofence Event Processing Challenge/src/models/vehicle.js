import mongoose from 'mongoose';

const VehicleSchema = new mongoose.Schema({
  vehicleId: { type: String, required: true, unique: true },
  currentZone: { type: String, default: null },
  lastLatitude: Number,
  lastLongitude: Number,
  lastUpdated: { type: Date, default: Date.now }
});


export default mongoose.model('Vehicle', VehicleSchema);