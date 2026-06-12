export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

export function readOptionalBooleanEnv(
  name: string,
  value: string | undefined,
): boolean {
  if (value === undefined || value === '') {
    return false;
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  throw new Error(`${name} must be set to 'true' or 'false'`);
}

export function readOptionalStringEnv(
  name: string,
  value: string | undefined,
): string | null {
  if (value === undefined || value === '') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${name} must not be blank`);
  }

  return trimmed;
}

export function requireOptionalEnvGroup<
  T extends Record<string, string | undefined>,
>(values: T): { [K in keyof T]: string } | null {
  const entries = Object.entries(values);

  if (!entries.some(([, value]) => value)) {
    return null;
  }

  return entries.reduce(
    (acc, [name, value]) => {
      acc[name as keyof T] = requireEnv(name, value);
      return acc;
    },
    {} as { [K in keyof T]: string },
  );
}
