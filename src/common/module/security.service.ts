import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';

@Injectable()
export class SecurityService {
  private IV_LENGTH: number;
  private ENC_ALG: string;
  private ENC_KEY: string;
  constructor(private configService: ConfigService) {
    this.IV_LENGTH = Number(
      this.configService.get<string>('IV_LENGTH') as string,
    );
    this.ENC_ALG = this.configService.get<string>('ENC_ALG') as string;
    this.ENC_KEY = this.configService.get<string>('ENC_KEY') as string;
  }

  async encrypt(plainText: string): Promise<string> {
    const iv = crypto.randomBytes(this.IV_LENGTH);

    const cipheriv = crypto.createCipheriv(this.ENC_ALG, this.ENC_KEY, iv);

    let encrypted = cipheriv.update(plainText, 'utf-8', 'hex');

    encrypted += cipheriv.final('hex');

    return `${iv.toString('hex')}::${encrypted}`;
  }

  async decrypt(cipherText: string): Promise<string | null> {
    if (!cipherText) return null;

    const [hexIV, encrypted] = cipherText.split('::') || [];

    const iv = Buffer.from(hexIV as string, 'hex');

    const decipheriv = crypto.createDecipheriv(this.ENC_ALG, this.ENC_KEY, iv);

    let decrypted = decipheriv.update(encrypted as string, 'hex', 'utf-8');

    decrypted += decipheriv.final('utf-8');

    return decrypted;
  }

  async hash(
    plainText: string,
    rounds: number = 12,
    minor: 'a' | 'b' | undefined = 'b',
  ): Promise<string> {
    const salt = await bcrypt.genSalt(rounds, minor);
    return await bcrypt.hash(plainText, salt);
  }

  async compare(plainText: string, cipherText: string): Promise<boolean> {
    return await bcrypt.compare(plainText, cipherText);
  }
}
