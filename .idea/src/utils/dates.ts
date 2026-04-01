// dates.ts

type ImportantDates = {
    REGISTRATION_START_DATE: Date;
    REGISTRATION_END_DATE: Date;
    VOTING_START_DATE: Date;
    VOTING_END_DATE: Date;
};

// Helper to safely parse date
const parseDate = (value: string | undefined, fallback: Date): Date => {
    if (!value) return fallback;

    const parsed = new Date(value);

    // Handle invalid date
    if (isNaN(parsed.getTime())) {
        console.warn(`Invalid date format: ${value}, using fallback`);
        return fallback;
    }

    return parsed;
};

export const impDates: ImportantDates = {
    REGISTRATION_START_DATE: parseDate(
        process.env.EXPO_PUBLIC_REGISTRATION_START_DATE,
        new Date(2026, 2, 27)
    ),

    REGISTRATION_END_DATE: parseDate(
        process.env.EXPO_PUBLIC_REGISTRATION_END_DATE,
        new Date(2026, 2, 30)
    ),

    VOTING_START_DATE: parseDate(
        process.env.EXPO_PUBLIC_VOTING_START_DATE,
        new Date(2026, 2, 30)
    ),

    VOTING_END_DATE: parseDate(
        process.env.EXPO_PUBLIC_VOTING_END_DATE,
        new Date(2026, 3, 2)
    ),
};