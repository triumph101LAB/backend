const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const User = require("../models/userModel")
const jwt = require("jsonwebtoken")

const signToken = id => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
})
}

const createSendToken = (user, statusCode, res) => {
    const token = signToken(user._id)

    // //remove the password from the output
    // user.password = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    })
}

exports.signUp = catchAsync( async (req, res, next) => {
    // const {fName,email, password, confirmPassword} = req.body || undefined

    // if (!email || !password || !confirmPassword || !fName){
    //     next(AppError("Fill all input fields", 400))
    // }
    // if(password.lenght() < 8){
    //     next(AppError("password should be at least 8 characters"))
    // }

    // if (password !== confirmPassword){
    //     next(AppError("passwords must be confirmed", 400))
    // }

    // const user = await User.create({
    //     fName: req.body.fName,
    //     email: req.body.email,
    //     password: req.body.password,
    //     confirmPassword: req.body.confirmPassword
    // })

    // createSendToken(user, 200, res)
    console.log(req.body)
})