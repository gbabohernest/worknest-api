import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { CreateUserSchema } from './dto/create-user.dto.js';
import { ListUsersQuerySchema } from './dto/list-users-query.dto.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(
    @Body(new ZodValidationPipe(CreateUserSchema))
    body: CreateUserSchema,
  ) {
    return this.usersService.create(body);
  }

  @Get('by-email/:email')
  findOneByEmail(@Param('email') email: string) {
    return this.usersService.findOneByEmail(email);
  }

  @Get()
  findAll(
    @Query(new ZodValidationPipe(ListUsersQuerySchema))
    query: typeof ListUsersQuerySchema,
  ) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  findOneById(
    @Param('id', new ParseUUIDPipe())
    id: string,
  ) {
    return this.usersService.findOneById(id);
  }
}
