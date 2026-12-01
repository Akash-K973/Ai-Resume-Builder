const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
   userId : {
    type: String,
    ref : "User",
   },
   title : {
    type : String,
   },
   template:{
      type : String,
      default: "modern"
   },
   personalInfo: {
    name: String,
    email: String,
    phone: String
   },
   education: [
     {
       institution: String,
       degree: String,
       fieldOfStudy: String,
       startDate: String,
       endDate: String,
       grade: String,
       location: String,
       description: String
     }
   ],
   experience: [
     {
       role: String,
       company: String,
       location: String,
       startDate: String,
       endDate: String,
       current: {
         type: Boolean,
         default: false
       },
       description: String,
       technologies: [String],
       impact: String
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
    timestamps: true,
});

module.exports = mongoose.model("Resume", resumeSchema);
