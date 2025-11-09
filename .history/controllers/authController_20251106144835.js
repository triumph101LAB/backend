const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")
const passsport = require("passport");
const passport = require("passport");
const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN

    e
})
}

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id)

    //remove the password from the output
    user.password = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    })
}

exports.signUp = catchAsync( async (req, res, next) => {
    const {fName,email, password, confirmPassword} = req.body || undefined

    if (!email || !password || !confirmPassword || !fName){
        next(new AppError("Fill all input fields", 400))
    }
    if(password.length < 8){
        next(new AppError("password should be at least 8 characters"))
    }

    if (password !== confirmPassword){
        next(new AppError("passwords must be confirmed", 400))
    }

    const user = await User.create({
        fName,
        email,
        password,
        confirmPassword
    })

    createSendToken(user, 201, res)
})

exports.login = catchAsync(async (req, res, next)=>{
    const { email, password } = req.body

    const user = await User.findOne({ email })
    if(!user || await user.comparepasswords(password, user.password)){
        next(new AppError("Incorrect username or password",404))
    }
    
    createSendToken(user, 200, res)
})

exports.googleLogin = passport.authenticate("google",{
    scope:["profile", "email"]
})
exports.googleRedirect = (req,res,next)=>{
    res.send("You reach the direct page")
} 