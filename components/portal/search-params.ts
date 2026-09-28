// What Next hands a page for its query string, and the first value of one parameter
export type SearchParams = { [key: string]: string | string[] | undefined };

export const firstParam = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
