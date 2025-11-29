import xlsx from 'xlsx';
import path from 'path';
import fs from 'fs';

const filePath = path.join(process.cwd(), 'data', 'leaderboard.xlsx');

export const getLeaderboardData = () => {
  return new Promise((resolve, reject) => {
    try {
      if (!fs.existsSync(filePath)) throw new Error(`File not found: ${filePath}`);

      const workbook = xlsx.readFile(filePath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      // Use "header: 1" for safe array-based parsing
      const rawRows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

      const leaderboard = [];

      for (let i = 2; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0) continue;

        const driverName = row[1]; // Column B
        
        // Stop at footer
        if (!driverName || driverName === 'Points Totals' || driverName === 'Spending Totals') break;

        // Parse Data
        const totalScore = parseInt(row[26], 10) || 0;
        const spent = parseFloat(row[27]) || 0;

        // Capture Rounds (Columns C to Z / Index 2 to 25) for Countback
        const roundScores = row.slice(2, 26).map(val => {
           if (typeof val === 'string') return 0; 
           return parseInt(val, 10) || 0;
        });

        leaderboard.push({
          driverId: driverName,
          score: totalScore,
          spent: spent,
          roundScores: roundScores,
          isTied: false
        });
      }

      // --- UPDATED SORTING LOGIC ---
      leaderboard.sort((a, b) => {
        // 1. Primary: Total Score (Descending - Higher is Better)
        if (b.score !== a.score) {
            return b.score - a.score;
        }

        // 2. Secondary: Budget Spent (Ascending - Lower is Better)
        // We restored this check here!
        if (a.spent !== b.spent) {
            return a.spent - b.spent;
        }

        // 3. Tertiary: Countback System (Descending - Higher Results are Better)
        // If Score AND Spent are identical, we check who had better individual races.
        const aRounds = [...a.roundScores].sort((x, y) => y - x);
        const bRounds = [...b.roundScores].sort((x, y) => y - x);

        for (let k = 0; k < aRounds.length; k++) {
          if (aRounds[k] !== bRounds[k]) {
            return bRounds[k] - aRounds[k];
          }
        }

        // 4. Quaternary: Alphabetical (Fallback for UI highlighting)
        a.isTied = true;
        b.isTied = true;
        return a.driverId.localeCompare(b.driverId);
      });

      // Format Output
      const rankedData = leaderboard.map((entry, index) => ({
        rank: index + 1,
        driverId: entry.driverId,
        score: entry.score,
        spent: entry.spent, // Included in response so you can verify the sort
        isTied: entry.isTied
      }));

      resolve(rankedData);

    } catch (error) {
      reject(error);
    }
  });
};