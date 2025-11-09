import AppError from "../utils/appError";
import catchAsync from "../utils/catchAsync";

export const signUp = catchAsync( async (req, res, next) => {
    next(AppError("Something went wrong", 400))
})