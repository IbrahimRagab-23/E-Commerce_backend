import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductService {
  constructor() {}

  async list() {
    return { name: 'samsung', price: 20000 };
  }
}
