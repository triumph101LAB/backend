import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")

const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
})
}

export const signUp = catchAsync( async (req, res, next) => {
    var {fName,email, password, confirmPassword} = req.boudy;

    if (!email || !password || !confirmPassword || !fName){
        next(AppError("Fill all input fields", 400))
    }
    if(password.lenght() < 8){
        next(AppError("password should be at least 8 characters"))
    }

    if (password !== confirmPassword){
        next(AppError("passwords must be confirmed", 400))
    }

    const user = await User.create({
        fName,email,password,confirmPassword
    })

})