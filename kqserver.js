
"scripts": {
  "start": "node kqserver.js"
}


const express = require("express");
const bodyParser = require("body-parser");
const mysql = require("mysql2");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname,"public")));

const db = mysql.createConnection({
  host:"localhost",
  user:"root",
  password:"root",
  database:"voting"
});

db.connect(err=>{
  if(err) console.error("DB connection failed:",err);
  else console.log("✅ MySQL Connected!");
});

app.get("/",(req,res)=>{
  res.sendFile(path.join(__dirname,"public","kqindex.html"));
});

app.get("/api/candidates",(req,res)=>{
  db.query("SELECT * FROM candidates",(err,results)=>{
    if(err) return res.status(500).json({error:err});
    res.json(results);
  });
});


// ✅ Submit vote
  app.post("/api/vote", (req, res) => {
    const { voter_id, king_candidate_id, queen_candidate_id } = req.body;
    console.log("📩 Incoming vote:", req.body); // Debug

  if (!voter_id || !king_candidate_id || !queen_candidate_id) {
    console.log("❌ Missing fields");
     return res.status(400).json({ message: "Invalid vote data" });
  }

 const checkSql = "SELECT * FROM votes WHERE voter_id=?";
  db.query(checkSql,[voter_id],(err,results)=>{
    if(err) {
      console.error("❌ DB Select Error:", err);
      return res.status(500).json({message:"dberror"});
    }

    if(results.length>0) {
      console.log("⚠️ Already voted:", voter_id);
      return res.json({message:"already"});
    }

    const insertSql = "INSERT INTO votes (voter_id, king_candidate_id, queen_candidate_id) VALUES (?,?,?)";
    db.query(insertSql,[voter_id, king_candidate_id, queen_candidate_id],(err2)=>{
      if(err2){
        console.error("❌ DB Insert Error:", err2);
        return res.status(500).json({message:"dberror"});
      }
      console.log("✅ Vote inserted:", voter_id);
      res.json({message:"success"});
    });
  });
});




app.get("/api/results",(req,res)=>{
  const sql = `
    SELECT c.id, c.name, c.type, c.photo,
      SUM(CASE WHEN c.id=v.king_candidate_id THEN 1 ELSE 0 END) AS king_votes,
      SUM(CASE WHEN c.id=v.queen_candidate_id THEN 1 ELSE 0 END) AS queen_votes
    FROM candidates c
    LEFT JOIN votes v ON c.id IN (v.king_candidate_id, v.queen_candidate_id)
    GROUP BY c.id
  `;
  db.query(sql,(err,results)=>{
    if(err) return res.status(500).json({error:err});
    res.json(results);
  });
});

app.listen(PORT,()=>console.log(`🚀 Server running at http://localhost:${PORT}`));
