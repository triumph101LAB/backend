import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")

const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
})
}

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id)

const cookieOptions =  {
        expires: new Date(
            Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000/*COVERT TO MILLISECONDS*/),
        httpOnly: true //prevents cross site scripting
        }

if(process.env.NODE_ENV === 'production') {
    cookieOptions.secure = true
}
    res.cookie('jwt', token, cookieOptions);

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