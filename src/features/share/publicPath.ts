/** "/u/alex-morgan" -> "alex-morgan". Any other path is the normal app. */
export function matchPublicPath(pathname: string): string | null {
  const m = /^\/u\/([a-z0-9-]{3,40})\/?$/i.exec(pathname);
  return m ? m[1].toLowerCase() : null;
}
