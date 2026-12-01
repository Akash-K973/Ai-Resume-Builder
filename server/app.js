const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const express = require('express');
const multer = require('multer');
const cookieParser = require("cookie-parser");
const connectDb = require("./config/database");
const cors = require("cors");
const https = require("https")

// 1. Import the modern SDK


const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.mjs');
const { resumeRouter } = require('./routes/resumeRouter');
const { authRouter } = require('./routes/Auth');
const { aiRouter } = require("./routes/Ai");
const { jobMatchRouter } = require("./routes/jobMatchRouter");

const app = express();
app.use(express.json());
const storage = multer.memoryStorage();
app.use(cookieParser());

app.use(cors({
  origin: process.env.FRONTEND_LINK,
  credentials: true
}));

// 2. Initialize the modern client using your custom variable name (process.env.AI_API)

const upload = multer({
    storage
});


app.use("/", resumeRouter);
app.use("/", authRouter);
app.use("/", jobMatchRouter);
app.use("/", aiRouter)
console.log("AI_API =", process.env.AI_API);
console.log("Length =", process.env.AI_API?.length);



// 3. Updated API route to match modern syntax requirements


// Start Server
if (connectDb()) {
    console.log("Database Connected!");
}

https.get("https://generativelanguage.googleapis.com", (res) => {
    console.log("Google Status:", res.statusCode);
}).on("error", (err) => {
    console.error("HTTPS Error:", err);
});

app.listen(process.env.PORT, () => {
    console.log(`Server running on ${process.env.PORT}`);
});



