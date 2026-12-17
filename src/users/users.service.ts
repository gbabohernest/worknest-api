import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from './entities/user.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import * as argon2 from 'argon2';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';

export type UserResponse = Pick<
  User,
  | 'id'
  | 'firstname'
  | 'lastname'
  | 'email'
  | 'isActive'
  | 'createdAt'
  | 'updatedAt'
>;

export interface PaginatedUsers {
  data: UserResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponse> {
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = this.userRepository.create({
      firstname: dto.firstName,
      lastname: dto.lastName,
      email: dto.email,
      password: passwordHash,
    });

    try {
      const savedUser = await this.userRepository.save(user);

      return this.toUserResponse(savedUser);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('A user with this email already exists');
      }

      throw error;
    }
  }

  async findAll(query: ListUsersQueryDto): Promise<PaginatedUsers> {
    const { page, limit, search, sortBy, sortOrder } = query;

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.firstName',
        'user.lastName',
        'user.email',
        'user.isActive',
        'user.createdAt',
        'user.updatedAt',
      ]);

    if (search) {
      queryBuilder.where(
        `(
          user.firstName LIKE :search
          OR user.lastName LIKE :search
          OR user.email LIKE :search
        )`,
        { search: `%${search}%` },
      );
    }

    const [users, total] = await queryBuilder
      .orderBy(`user.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: users.map((user) => this.toUserResponse(user)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneById(id: string): Promise<UserResponse> {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} was not found`);
    }

    return this.toUserResponse(user);
  }

  async findOneByEmail(email: string): Promise<UserResponse> {
    const user = await this.userRepository.findOneBy({
      email: email.toLowerCase(),
    });

    if (!user) {
      throw new NotFoundException('User was not found');
    }

    return this.toUserResponse(user);
  }

  private toUserResponse(user: User): UserResponse {
    const { id, firstname, lastname, email, isActive, createdAt, updatedAt } =
      user;

    return {
      id,
      firstname,
      lastname,
      email,
      isActive,
      createdAt,
      updatedAt,
    };
  }
}
