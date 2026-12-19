const express=require('express')
const stdController=require('../Controller/studentController')
const authController=require('../Controller/authController')

const router=new express.Router()

//account access
router.post('/register',authController.registerController)
router.post('/login',authController.loginController)

router.use(authController.verifyToken)

//add student
router.post('/add',stdController.addStudentController)

//all students
router.get('/all-std',stdController.getStudentController)

//single student
router.get('/get-std/:id',stdController.getSingleStudentController)

//dlt student
router.delete('/dlt/:id',stdController.dltStudentController)

//update student
router.put('/edit/:id',stdController.updateStudentController)

module.exports=router
