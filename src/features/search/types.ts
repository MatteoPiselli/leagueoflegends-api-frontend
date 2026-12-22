/** Result of the search form. */
export type SearchState = {
  error: string | null;
  /** What was typed, put back in the field: React resets a form after every action. */
  value: string;
};
