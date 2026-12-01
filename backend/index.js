import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";

const app = express();

const PORT = process.env.PORT || 3000;

connectDB().then(() => { 
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
})



