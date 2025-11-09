const dotenv  = require("dotenv")
dotenv.config({ path:"./config.env"})
const app = require("./app")
const mongoose = require("mongoose")
const port = process.env.PORT || 3030

mon
app.listen(port, () =>{
    console.log(`Server started on ${port}`)
})
