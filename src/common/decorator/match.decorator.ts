import { registerDecorator, ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";

@ValidatorConstraint({ name: 'MatchBetweenFields', async: false })
export class MatchBetweenFields<T=any> implements ValidatorConstraintInterface {
  validate(value:T, args: ValidationArguments) {
    // console.log({value,args});
    
    return value == args.object[args.constraints[0]]
  }

  defaultMessage(args?: ValidationArguments) {
    return `Fail to match between ${args?.property} and ${args?.constraints[0]}`;
  }
}

export function IsMatch<T = any>(constraints:string[] = [],validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints,
      validator: MatchBetweenFields<T>,
    });
  };
}







// @ValidatorConstraint({ name: 'MatchBetweenFields', async: false })
// export class MatchBetweenFields<T=any> implements ValidatorConstraintInterface {
//   validate(value:T, args: ValidationArguments) {
//     // console.log({value,args});
    
//     return value == args.object["password"]
//   }

//   defaultMessage(args?: ValidationArguments) {
//     return `Fail to match between password and confirmationPassword`;
//   }
// }

// @Validate(MatchBetweenFields<string>,{message:"password miss match"})
// confirmPassword!:string;