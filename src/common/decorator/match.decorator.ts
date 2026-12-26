import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraintInterface,
} from 'class-validator';

export class CompareConstraint implements ValidatorConstraintInterface {
  validate(currentValue: any, validationArguments: ValidationArguments) {
    return (
      currentValue ===
      (validationArguments.object as Record<string, any>)[
        validationArguments.constraints[0]
      ]
    );
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return `${validationArguments?.property} mismatch with ${validationArguments?.constraints[0]}`;
  }
}

export function IsMatch(
  property: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'IsMatch',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [property],
      options: validationOptions,
      validator: CompareConstraint,
    });
  };
}
