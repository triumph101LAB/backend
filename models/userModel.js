
const { Schema, model } = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcryptjs");

const userSchema = new Schema({
    fName: {
        type: String,
        reqiured: [true, "full name is required"]
    },
    email: {
        type: String,
        unique: [true, 'User with this email already exists'],
        required: [true, 'Email is required'],
        validate: {
            validator: function (email) {
                return validator.isEmail(email)
            },
            message: props => `${props.value} is not a valid email`
        }
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        select: false 
    },
    confirmPassword: {
        type: String,
        required: [true, 'confirm password'],
        validate: { // Corrected the 'validator' key
            validator: function(el){
                return el === this.password
            },
            message: "Password does not match"
        },
        select: false // Hide this field too
    },
    
    googleRefreshToken: {
        type: String,
        select: false // Hide this token from all API responses for security
    }
    

}, {timestamps: true});

userSchema.pre('save', async function(next){
    
    if (!this.isModified('password')) return next();

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(this.password, salt);

    this.password = hash;
    this.confirmPassword = undefined;

    next();
});

// Your comparepasswords method (looks good)
userSchema.methods.comparepasswords = async function(candidatePassword, userPassword){
    return await bcrypt.compare(candidatePassword, userPassword);
};

module.exports = model('User', userSchema);