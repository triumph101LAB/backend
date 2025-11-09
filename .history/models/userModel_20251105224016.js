const { Schema, model } = require("mongoose")
const validator = require("validator")
const bcrypt = require("bcryptjs")

const userSchema = new Schema({
    fName: {
        type: String,
        reqiured:[true,"full name is required"]
    },
    email: {
        type: String,
        unique: [true,'User with this email already exists'],
        required: [true, 'Email is required'],
        validate: {
            validator: function (email) {
                return validator.isEmail(email)
            },
            message: props => `${props.value} is not a valid email`
        }
    },
    password:{
        type:String,
        required:[true, 'Password is required'],
    },
    confirmPassword:{
        type:String,
        required:[true,'confirm password'],
        validator:{
            validator: function(password){
                return password  === confirmPassword
            },
            message: "Password does not match"
        },
    }
}, {timestamps:true},)// for tracking updates on the user's account

userSchema.pre('save', async function(next){
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(this.password, salt);

    this.password = hash
    this.confirmPassword = undefined

    next()
})

userSchema.methods.comparepasswords = async function(candidatePassword, userPassword){
    return await bcrypt.compare(candidatePassword, userPassword)
}

module.exports = model('User', userSchema)