import { Transform } from "class-transformer";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class PaginateDto {
    @Transform(({value})=>Number(value))
    @IsInt()
    @Min(1)
    @IsOptional()
    page?:number;

    @Transform(({value})=>Number(value))
    @IsInt()
    @Min(1)
    @IsOptional()
    size?:number;

    @IsString()
    @IsOptional()
    search?:string;
}