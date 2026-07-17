import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ZodType } from "zod";


@Injectable()
export class CustomValidationPipe<T = any> implements PipeTransform{
    constructor(private schema:ZodType){}
    transform(value: T, metadata: ArgumentMetadata) {
        console.log({value,metadata});
        const {success,error} = this.schema.safeParse(value)
        if(!success){
            throw new BadRequestException({
                message:"validation error",
                cause:{issues:error.issues.map(issue=>{return {path:issue.path,message:issue.message}})}
            })
        }
        return value
    }
}

// console.log({value,metadata});
// if(value.password !== value.confirmPassword){
//     throw new BadRequestException("password missmatch")
// }
// const [firstName,lastName] = value.username?.split(" ") || []
// console.log({firstName,lastName});
// if(!firstName || !lastName){
//   throw new BadRequestException("Invalid username format")
// }   
// value.firstName = firstName;
// value.lastName = lastName;
// value.gender = Boolean(value.gender)  //اقدر ازود