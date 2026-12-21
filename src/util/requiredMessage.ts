export interface RequiredField {
  label: string;
  // Whether the field is empty, and whether it has been left or the form submitted
  invalid: boolean;
  touched: boolean;
}

// One message naming every required field that was left empty, for example "Username and password are required".
// Gives undefined while every field is filled in or has not been touched yet.
export const requiredMessage = (fields: RequiredField[]): string | undefined => {
  const missing = fields.filter(({ invalid, touched }) => invalid && touched).map(({ label }) => label);
  if (!missing.length) {
    return undefined;
  }

  const [first, ...rest] = missing;
  const names = [first, ...rest.map((label) => label.toLowerCase())];
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : first;
  return `${list} ${missing.length > 1 ? 'are' : 'is'} required`;
};
