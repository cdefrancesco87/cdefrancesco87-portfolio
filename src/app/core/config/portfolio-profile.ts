export const OWNER_NAME = 'Claudio De Francesco';
export const CONTACT_EMAIL = 'c.defrancesco.dev@gmail.com';
export const CAREER_START_YEAR = 2016;

export const CONTACT_URL = `mailto:${CONTACT_EMAIL}?subject=Opportunit%C3%A0%20di%20lavoro`;

export function getExperienceYears(currentYear = new Date().getFullYear()): number {
  return currentYear - CAREER_START_YEAR;
}
