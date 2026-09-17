const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
   userId : {
    type:String,
    ref : "User",
   },
   title : {
    type : String,
   },
   template:{
      type : String,
      default:"modern"
   },
    personalInfo: {

   name: String,

   email: String,

   phone: String
   },
   education: [
   {
      degree: String
   }
],
   experience: [
   {
      role: String
   }
],
   skills : {
    type : [String],
   },
  projects: [
    {
      title: String,
      description: String,
      technologies: [String],
      impact: String,
      link: String
    }
  ]
}, {
    timestamps:true,
})

module.exports =  mongoose.model("Resume", resumeSchema);
