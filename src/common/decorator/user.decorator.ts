import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { HUserDocument } from '../model';
import { IAuthRequest } from '../interfaces';

export const User = createParamDecorator(
  (data: unknown, context: ExecutionContext) => {
    let user!: HUserDocument;

    switch (context.getType()) {
      case 'http':
        user = (context.switchToHttp().getRequest() as IAuthRequest).credentials
          .user;
        break;
      default:
        break;
    }

    return user;
  },
);
