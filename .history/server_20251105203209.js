const dotenv  = require("dotenv")
dotenv.config({ path:"./config.env"})
const app = require("./app")
const mongoose = require("mongoose")
const port = process.env.PORT || 3030
const uri = process.env.MOGODB
mongoose.connect
app.listen(port, () =>{
    console.log(`Server started on ${port}`)
})
