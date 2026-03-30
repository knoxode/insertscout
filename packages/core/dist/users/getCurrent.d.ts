export declare function getCurrentUserCore(userId: string): Promise<{
    image: string | null;
    id: string;
    name: string;
    createdAt: Date;
    email: string;
    emailVerified: boolean;
    role: string;
    userEmailPreference: string;
    onboardingCompleted: boolean;
    updatedAt: Date;
}>;
