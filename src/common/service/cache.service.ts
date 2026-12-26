import { Inject, Injectable } from '@nestjs/common';
import { RedisArgument, type RedisClientType } from 'redis';

@Injectable()
export class CacheService {
  constructor(
    @Inject('REDIS_CLIENT') private readonly client: RedisClientType,
  ) {}

  async set({
    key,
    value,
    ttl,
  }: {
    key: RedisArgument;
    value: number | RedisArgument;
    ttl?: number;
  }) {
    if (typeof value == 'object') {
      value = JSON.stringify(value);
    }
    return await this.client.set(key, value, ttl ? { EX: ttl } : {});
  }

  async get({ key }: { key: RedisArgument }) {
    let value = await this.client.get(key);
    try {
      return JSON.parse(value as string);
    } catch (error) {
      return value;
    }
  }

  async exists({ key }: { key: RedisArgument }) {
    return await this.client.exists(key);
  }

  async update({
    key,
    value,
    ttl,
  }: {
    key: RedisArgument;
    value: number | RedisArgument;
    ttl?: number;
  }) {
    if (!(await this.exists({ key }))) {
      return 0;
    }
    return await this.set({ key, value, ttl: ttl as number });
  }

  async del({ keys }: { keys: RedisArgument | string[] }) {
    // Redis rejects DEL with no keys, so skip the call when there is nothing to delete
    if (Array.isArray(keys) && keys.length === 0) return 0;
    return await this.client.del(keys);
  }

  async keys({ prefix }: { prefix: RedisArgument }) {
    return await this.client.keys(`${prefix}*`);
  }

  async ttl({ key }: { key: RedisArgument }) {
    return await this.client.ttl(key);
  }

  async expire({ key, ttl }: { key: RedisArgument; ttl?: number }) {
    return await this.client.expire(key, ttl as number);
  }

  async incBy({ key, value = 1 }: { key: RedisArgument; value?: number }) {
    return await this.client.incrBy(key, value);
  }

  async decrBy({ key, value = 1 }: { key: RedisArgument; value?: number }) {
    return await this.client.decrBy(key, value);
  }

  async sAdd({ key, value }: { key: string; value: string }) {
    return await this.client.sAdd(key, value);
  }

  async sRem({ key, value }: { key: string; value: string }) {
    return await this.client.sRem(key, value);
  }

  async sMembers({ key }: { key: string }) {
    return await this.client.sMembers(key);
  }

  async sCard({ key }: { key: string }) {
    return await this.client.sCard(key);
  }
}
