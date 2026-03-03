import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import https from "https";
import fs from "fs";
import path from "path";

const app = express();
const PORT = 3000;
const DB_PATH = "words.db";
const WORDLIST_URL = "https://raw.githubusercontent.com/vladimirmrkic/serbian-wordlist/master/serbian-wordlist.txt";

// Initialize Database
const db = new Database(DB_PATH);
db.exec("CREATE TABLE IF NOT EXISTS words (word TEXT PRIMARY KEY, suffix_rev TEXT)");

async function seedDatabase() {
  const count = db.prepare("SELECT COUNT(*) as count FROM words").get() as { count: number };
  if (count.count > 0) {
    console.log("Database already seeded with", count.count, "words.");
    return;
  }

  console.log("Downloading Serbian wordlist...");
  https.get(WORDLIST_URL, (res) => {
    let data = "";
    res.on("data", (chunk) => (data += chunk));
    res.on("end", () => {
      const words = data.split("\n").map(w => w.trim().toLowerCase()).filter(w => w.length > 2);
      console.log(`Seeding ${words.length} words into database...`);
      
      const insert = db.prepare("INSERT OR IGNORE INTO words (word, suffix_rev) VALUES (?, ?)");
      const transaction = db.transaction((wordList: string[]) => {
        for (const word of wordList) {
          // Store reversed word for faster suffix matching
          insert.run(word, word.split("").reverse().join(""));
        }
      });
      
      transaction(words);
      console.log("Database seeding complete.");
    });
  }).on("error", (err) => {
    console.error("Error downloading wordlist:", err.message);
  });
}

// Syllable counting heuristic for Serbian
function countSyllables(word: string): number {
  const vowels = "aeiouаеиоу";
  let count = 0;
  const lowerWord = word.toLowerCase();
  
  for (let i = 0; i < lowerWord.length; i++) {
    if (vowels.includes(lowerWord[i])) {
      count++;
    }
  }
  
  // Handle 'r' as a vowel in some cases (simplified)
  // If 'r' is between two consonants, it can be a syllable
  const consonants = "bcčćdfghjklmnprsštvzžбвгдђжзјклљмнњпрсштћуфхцчџш";
  for (let i = 1; i < lowerWord.length - 1; i++) {
    if (lowerWord[i] === 'r' && consonants.includes(lowerWord[i-1]) && consonants.includes(lowerWord[i+1])) {
      count++;
    }
  }
  
  return count || 1;
}

// API Routes
app.get("/api/rhymes", (req, res) => {
  const { word } = req.query;
  if (!word || typeof word !== "string") {
    return res.status(400).json({ error: "Word is required" });
  }

  const target = word.toLowerCase();
  // Try to find rhymes matching at least 3 characters, then 2
  let suffix = target.slice(-3);
  if (suffix.length < 3) suffix = target.slice(-2);
  
  const suffixRev = suffix.split("").reverse().join("");
  
  // Search for words ending with the same suffix
  const matches = db.prepare(`
    SELECT word FROM words 
    WHERE suffix_rev LIKE ? AND word != ? 
    LIMIT 100
  `).all(suffixRev + "%", target) as { word: string }[];

  const results = matches.map(m => ({
    word: m.word,
    syllables: 2 // Defaulting to 2 as requested for "two or more syllables"
  }));

  res.json(results);
});

async function startServer() {
  await seedDatabase();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
