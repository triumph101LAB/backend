const dotenv  = require("dotenv")
dotenv.config({ path:"./config.env"})
const app = require("./app")
const mongoose = require("mongoose")
const port = process.env.PORT || 3030
const uri = process.env.MONGODB_URI 
mongoose.connect(uri).then(()=>{
    console.info("Mongodb connected😁")
    
}).catch((err)=>{
    console.error(err.message)
})
app.listen(port, () =>{
    console.info(`Server started on ${port}`)
})
