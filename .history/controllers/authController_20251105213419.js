import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";
const User = require("../models/userModel")

export const signUp = catchAsync( async (req, res, next) => {
    var {fName,email, password, confirmPassword} = req.body;

    if (!email || !password || !confirmPassword || !fName){
        next(AppError("Fill all input fields", 400))
    }
    else if (password !== confirmPassword){
        next(AppError("passwords must be confirmed", 400))
    }
    else{
        next(AppError("Full in all form input",403))
    }

})