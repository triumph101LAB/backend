
const dotenv  = require("dotenv")
dotenv.config({ path:"./config.env"})
const app = require("./app")
const mongoose = require("mongoose")

// 1. IMPORT YOUR CRON JOB STARTER
const { startCronJobs } = require('./services/cronFile'); // Adjust path if needed

const port = process.env.PORT || 3030
const uri = process.env.MONGODB_URI 

mongoose.connect(uri).then(()=>{
    console.info("Mongodb connected😁")
    
    // 2. START THE CRON JOBS *AFTER* THE DB IS CONNECTED
    // This ensures your cron job can read/write to the database
    startCronJobs(); 

}).catch((err)=>{
    console.error(err.message)
})

app.listen(port, () =>{
    console.info(`Server started on ${port}`)
})