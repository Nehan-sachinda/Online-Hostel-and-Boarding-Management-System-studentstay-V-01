// Type augmentation for api.ts to add parentEmail support
declare module '../utils/api' {
    export const authAPI: {
        register: (body: {
            email: string;
            password: string;
            role: string;
            fullName: string;
            phone?: string;
            parentEmail?: string;
        }) => Promise<any>;
        login: (email: string, password: string) => Promise<any>;
        getCurrentUser: () => Promise<any>;
    };
}
