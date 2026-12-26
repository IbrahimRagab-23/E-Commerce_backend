import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { ZodType } from 'zod';

@Injectable()
export class CValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const validationResult = this.schema.safeParse(value);

    if (!validationResult.success) {
      throw new BadRequestException({
        message: 'validation Error',
        cause: { issues: validationResult.error.issues },
      });
    }

    return validationResult.data;
  }
}
