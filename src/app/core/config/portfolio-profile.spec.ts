import {
  CAREER_START_YEAR,
  CONTACT_EMAIL,
  CONTACT_URL,
  getExperienceYears,
  OWNER_NAME,
} from './portfolio-profile';

describe('portfolio profile configuration', () => {
  it('should expose the profile values and contact URL', () => {
    expect(OWNER_NAME).toBe('Claudio De Francesco');
    expect(CONTACT_EMAIL).toBe('c.defrancesco.dev@gmail.com');
    expect(CAREER_START_YEAR).toBe(2016);
    expect(CONTACT_URL).toBe(
      'mailto:c.defrancesco.dev@gmail.com?subject=Opportunit%C3%A0%20di%20lavoro',
    );
  });

  it('should calculate experience years for the current year', () => {
    expect(getExperienceYears(2026)).toBe(10);
  });
});
