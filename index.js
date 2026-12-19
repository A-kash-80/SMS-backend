require('dotenv').config()
const express=require('express')
const cors=require('cors')
const router=require('./Routes/allRoutes')
require('./db/db')

const server=express()
server.use(cors())
server.use(express.json({limit:'5mb'}))
server.use(router)

const PORT=3000

server.listen(PORT,()=>{
    console.log("server running and waiting for client request");
    
})

server.get('/',(req,res)=>{
    res.status(200).send("server started")
})
