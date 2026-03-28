export declare function getCurrentUserCore(userId: string): Promise<{
    image: string | null;
    id: string;
    createdAt: Date;
    name: string;
    email: string;
    emailVerified: boolean;
    role: string;
    userEmailPreference: string;
    updatedAt: Date;
}>;
