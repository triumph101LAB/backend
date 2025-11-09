const { Schema, model } = require("mongoose")
// use the 'validator' package (not 'validatorjs')
const validator = require("validator")

const userSchema = new Schema({
    email: {
        type: String,
        unique: true,
        required: [true, 'Email is required'],
        validate: {
            validator: function (email) {
                return validator.isEmail(email) // must return boolean
            },
            message: props => `${props.value} is not a valid email`
        }
    }
})

// export the model
module.exports = model('User', userSchema)