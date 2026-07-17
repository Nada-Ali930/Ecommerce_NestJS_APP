import { JwtPayload } from 'jsonwebtoken';
import { Request } from "express";
import { HUserDocument } from "../model";

export interface IAuthRequest extends Request {
    credentials:{user:HUserDocument,decodedToken:JwtPayload}
}