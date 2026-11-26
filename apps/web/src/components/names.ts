/** A club's name without the "Akademiyasi / Academy / Akademie" ending, where space is short. */
export const shortClubName = (name: string): string => name.replace(/\s+(Akademiyasi|Academy|Akademie)$/i, '') || name;
