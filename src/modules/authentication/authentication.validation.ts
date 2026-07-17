import {z} from 'zod'

export const generalValidationFields = {
   email:z.email({error:"Invalid Email adress"}),
   password:z.string({error:"password is required"}).regex(/^\w{8,16}$/),
   phone:z.string({error:"Phone is required"}).regex(/^(00201|\+201|01)(0|1|2|5)\d{8}$/),
   username:z.string({error:"usernsme is mandatory"}).min(2,{error:"min is 2 char"}).max(25,{error:"max is 25 char"}),
   confirmPassword:z.string({error:"confirm password is required"}),
   otp:z.string({error:"otp is required"}).regex(/^\d{6}$/),
   file:function(mimetype:string[]){
      return z.strictObject({
         fieldname: z.string(),
         originalname: z.string(),
         encoding: z.string(),
         mimetype: z.enum(mimetype),
         buffer: z.any().optional(), //اوقات انا هرفع من path واوقات من memory  
         path: z.any().optional(),
         size: z.number()
      }).superRefine((args,ctx)=>{
         if(!args.path && !args.buffer){
            ctx.addIssue({
               code:'custom',
               path:['buffer'],
               message:"buffer is required"
            })
         }
      })
   }
}

export const login = z.strictObject({
    email:generalValidationFields.email,
    password:generalValidationFields.password,
})

export const signup = login.safeExtend({
    username:generalValidationFields.username,
    confirmPassword:generalValidationFields.confirmPassword
}).superRefine((data,ctx)=>{
    if(data.confirmPassword!=data.password){
        ctx.addIssue({
            code:'custom',
            path:['confirmPassword'],
            message:"password mismatch confirmPassword"
        })
    }

})

