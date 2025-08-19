const express=require('express');
const nodemailer=require('nodemailer');
   

const app=express();
app.use(express.json());  

//post/send-mail
app.post('/send-mail',async(req,res)=>{
    const{to,subject,text,html}=req.body;

    if(!to || !subject || (!text && !html)){
        return res.status(400).json({error:`please provide to,subject and either text or html`})
    }
    try{
        let transporter=nodemailer.createTransport({
            service:'gmail',
            auth:{
                user:'zarnakanani007@gmail.com',
                pass:'rsxp keyy rumd yjri'
            }
        });


        //setup email data
        let mailOptions={
            from:'kanani zarnaa',
            to,
            subject,
            text,
            html,
       };
       let info=await transporter.sendMail(mailOptions);

       res.json({message:'email sent ',messageId:info.messageId});
    }catch(error){
        console.error(error);
        res.status(500).json({error:'failed to send email'})
    }
})

//start the server
const PORT=3000;
app.listen(PORT,()=>{
    console.log(`server started on port http://localhost:${PORT}`);
    
})

  
//   POST http://localhost:3000/send-mail
// Content-Type: application/json

// {
//   "to": "recipient@example.com",
//   "subject": "Hello from NodeMailer",
//   "text": "This is a plain text message",
//   "html": "<h1>This is an HTML message</h1>"
// }
