const dotenv  = require("dotenv")
dotenv.config({ path:"./config.env"})
const app = require("./app")
const mongoo
const port = process.env.PORT || 3030

app.listen(port, () =>{
    console.log(`Server started on ${port}`)
})
