export declare function getCurrentUserCore(userId: string): Promise<{
    image: string | null;
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
