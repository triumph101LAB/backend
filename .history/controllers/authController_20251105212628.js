import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";
const User = require("../models/userModel")

export const signUp = catchAsync( async (req, res, next) => {
    var {fName,email, password, confirmPassword} = req.body;
    if (password.legnth >=8){
        nex
    }
    // if(email && password){
    //     console.log("sign up successful")
    // } else {
    //     next(AppError("Passwords dont match", 403))
    // }
})