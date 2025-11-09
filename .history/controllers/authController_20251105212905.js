import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";
const User = require("../models/userModel")

export const signUp = catchAsync( async (req, res, next) => {
    var {fName,email, password, confirmPassword} = req.body;

    if (email && password && confirmPassword && fName){
        if (password.lenght)
    }
    else{
        next(AppError("Full in all form input",403))
    }

})