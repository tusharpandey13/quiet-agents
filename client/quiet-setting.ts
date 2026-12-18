// The "Quiet agent turns" value as this client last read it. Transformers are synchronous, so they read this variable.
let quiet = true;
export const isQuiet = () => quiet;
export const setQuiet = (value: boolean) => { quiet = value; };
