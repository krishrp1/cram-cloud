// "asha.cs24@bmsce.ac.in" -> "Asha": the first part of a college email.
export function displayName(email: string): string {
  const first = (email.split("@")[0] ?? email).split(".")[0] ?? email;
  return first.charAt(0).toUpperCase() + first.slice(1);
}
