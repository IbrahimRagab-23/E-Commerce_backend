// Extracts the token from an "Authorization: Bearer <token>" header.
export const extractBearerToken = (header?: string): string | undefined => {
  if (!header) return undefined;

  const [scheme, token] = header.trim().split(/\s+/);

  return scheme === 'Bearer' && token ? token : undefined;
};
