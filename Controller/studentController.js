const students=require('../Model/studentModel')

//add student
exports.addStudentController=async(req,res)=>{
    const {username,email,cgpa,dept,image}=req.body
    const existingstd=await students.findOne({email})
    if(existingstd){
        res.status(409).json({
            success:false,
            message:"student already exist",
            data:{}
        })
    }
    else{
        const newStd=await students.create({username,email,cgpa,dept,image,ownerId:req.userId})
        res.status(201).json({
            success:true,
            message:"student added",
            data: newStd
        })
    }
}

//get all students
exports.getStudentController=async(req,res)=>{
   const studentList=await students.find()
   res.status(201).json({
            success:true,
            message:"student list",
            data:studentList
   })
}

//get single student
exports.getSingleStudentController=async(req,res)=>{

    const {id}=req.params

   const std=await students.findOne({_id:id,ownerId:req.userId})
   if(std){
    res.status(201).json({
            success:true,
            message:"student found",
            data:std
   })
   }
   else{
    res.status(409).json({
            success:false,
            message:"student not found",
            data:{}
   })
   }
}

//delete student
exports.dltStudentController=async(req,res)=>{

    const {id}=req.params

   const dltedStudentDetails=await students.findOneAndDelete({_id:id,ownerId:req.userId})
   if(!dltedStudentDetails){
    return res.status(404).json({
        success:false,
        message:"student not found or you do not own this record",
        data:{}
    })
   }
     res.status(201).json({
            success:true,
            message:"student deleted",
            data:dltedStudentDetails
   })
}

//edit student

exports.updateStudentController=async(req,res)=>{

    const {id}=req.params
    const {username,email,dept,cgpa,image}=req.body

   const updateStudentDetails=await students.findOneAndUpdate({_id:id,ownerId:req.userId},{username,email,dept,cgpa,image},{new:true})
   if(!updateStudentDetails){
    return res.status(404).json({
        success:false,
        message:"student not found or you do not own this record",
        data:{}
    })
   }
     res.status(201).json({
            success:true,
            message:"student updated",
            data:updateStudentDetails
   })
}
