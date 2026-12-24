export const cleanEmail = (email: string) => email.trim().toLowerCase();

export const isIllinoisEmail = (email: string) =>
  /^[^\s@]+@illinois\.edu$/.test(cleanEmail(email));
