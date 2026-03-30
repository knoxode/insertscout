export declare function checkOnboarding(userId: string): Promise<boolean>;
export declare function markOnboardingCompleted(userId: string): Promise<{
    id: string;
    onboardingCompleted: boolean;
}>;
