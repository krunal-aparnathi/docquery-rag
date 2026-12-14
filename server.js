import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import pool from './src/config/db.js';
import ragRoutes from './src/routes/rag.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.resolve("./public")));
app.use(express.json());
app.use(cors());

app.get('/health', async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({ status: "ok", dbTime: result.rows[0].now });
    }
    catch (e) {
        res.status(500).json({status: "ERROR", description: e});
    }
})


app.use("/api", ragRoutes);


//global error handler 
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

app.listen(PORT, () => {
    console.log(`server is running on port: ${PORT}`);
});