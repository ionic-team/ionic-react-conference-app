// The theme color of a category, for example "var(--ion-color-tooling)"
export const categoryColor = (category: string): string => `var(--ion-color-${category.toLowerCase()})`;

// The card surface of a category, for example "var(--ion-color-tooling-surface)"
export const categorySurface = (category: string): string => `var(--ion-color-${category.toLowerCase()}-surface)`;
