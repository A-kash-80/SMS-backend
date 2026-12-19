const mongoose=require('mongoose')

const studentSchema = new mongoose.Schema({

    username:{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true
    },
    dept:{
        type:String,
        required:true
    },
    cgpa:{
        type:Number,
        required:true
    },
    image:{
        type:String,
        default:''
    },
    ownerId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'users'
    }
})

const students=mongoose.model("students",studentSchema)
module.exports=students
