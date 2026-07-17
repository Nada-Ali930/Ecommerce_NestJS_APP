import  { Injectable , NestInterceptor , ExecutionContext , CallHandler , RequestTimeoutException} from '@nestjs/common';
import { Observable } from 'rxjs';
import { IAuthRequest } from '../interfaces';
;

@Injectable()
export class LanguageInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    
    switch (context.getType()) {
      case "http":
        const req = (context.switchToHttp().getRequest() as IAuthRequest)
        req.headers['accept-language'] ??= req.credentials?.user?.lang ?? "en"
        break;
    
      default:
        break;
    }

    const now = Date.now();
    return next.handle().pipe();
  }
}
