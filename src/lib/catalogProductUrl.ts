const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const catalogProductId = (slug: string): string | null => {
  const match = slug.match(UUID);
  if (!match || (match.index !== 0 && slug[(match.index ?? 0) - 1] !== "-")) return null;
  return match[0].toLowerCase();
};

export const catalogProductPath = (id: string, name: string): string => {
  const slug = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `/katalog/${slug ? `${slug}-` : ""}${id}`;
};