const mongoose=require('mongoose');

const messageSchema=new mongoose.Schema({
    user:String,
    text:String,
    fileUrl:String,
    fileType:String,
    time:String,
    to:String,
    type:{type:String,enum:['message','Private','file']}
},{timestamps:true})

module.exports=mongoose.model('Message',messageSchema)