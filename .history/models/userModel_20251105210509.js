const { Schema, model } = require("mongoose")
const validator = require("validatorjs")

const userSchema = new Schema({
    email: {
        type: String,
        unique:[true,'User email already exists'],\
        validate: validator(function (email) {
            validator.isEmail
        }, message: "")
    }
})