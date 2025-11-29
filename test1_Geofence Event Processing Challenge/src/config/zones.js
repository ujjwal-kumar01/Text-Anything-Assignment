// source:  Defining simple geographic zones
export const ZONES = {
  downtown: {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [[
        [-122.4194, 37.7749], [-122.4094, 37.7749], 
        [-122.4094, 37.7849], [-122.4194, 37.7849], 
        [-122.4194, 37.7749]
      ]]
    }
  },
  airport: {
    type: "Feature",
    geometry: {
      type: "Polygon",
      coordinates: [[
        [-122.3790, 37.6213], [-122.3690, 37.6213], 
        [-122.3690, 37.6313], [-122.3790, 37.6313], 
        [-122.3790, 37.6213]
      ]]
    }
  }
};