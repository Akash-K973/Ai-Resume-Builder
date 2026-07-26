const mongoose = require('mongoose');
const validator = require("validator");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const userSchema = new mongoose.Schema({
    firstName : {
        type : String,
        required:true,
        minLength:4,
        maxLength:50,
        index:true,
    },
    lastName : {
        type : String
    },
    emailId : {
        type : String,
        required:true,
        trim:true,
        lowercase:true,
        unique:true,
        validate(value){
            if(!validator.isEmail(value)){
                throw new Error("Invalid Email");
            }
        }
    },
    password : {
        type : String ,
        required:true
    },
},{
    timestamps:true,
}
);


userSchema.methods.getJWT = async function(){
    const user = this;
    const token = await jwt.sign({_id:user._id},"DEV@Tinder$790",{
                expiresIn:"7d"
            });
            return token;
}

userSchema.methods.validatePassword= async function(passwordInput){
    const user = this;
    const passwordHash = user.password;
    const isPasswordValid = await bcrypt.compare(passwordInput,passwordHash);

    return isPasswordValid;
}

module.exports =  mongoose.model("User", userSchema);