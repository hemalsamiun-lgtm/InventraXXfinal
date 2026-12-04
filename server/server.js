import "dotenv/config";
import app from "./app.js";
import {connectDB} from "./config/db.js";
import {startAlertJob} from "./jobs/alerts.js";
import {startAutomationJobs} from "./jobs/automation.js";
const PORT=process.env.PORT||5000;
if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32) throw new Error("JWT_SECRET must be at least 32 characters");
await connectDB();
app.listen(PORT,()=>{console.log(`InventreXX API running on port ${PORT}`);startAlertJob();startAutomationJobs();});