import express from 'express';
import cors from 'cors';
import { getLeaderboardData } from './service.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/leaderboard', async (req, res) => {
  try {
    const data = await getLeaderboardData();
    
    // Engineering Judgment: Support both "limit" (page size) and "page" (offset)
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    
    // Calculate start and end indices
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const pagedData = data.slice(startIndex, endIndex);

    res.json({
      status: "success",
      page: page,
      limit: limit,
      total_drivers: data.length,
      total_pages: Math.ceil(data.length / limit), // Helpful for frontend
      data: pagedData
    });
  } catch (error) {
    console.error("Error:", error.message);
    res.status(500).json({ error: "Failed to process leaderboard data" });
  }
});

const PORT = 4000;
app.listen(PORT, () => console.log(`Leaderboard Service running on http://localhost:${PORT}`));