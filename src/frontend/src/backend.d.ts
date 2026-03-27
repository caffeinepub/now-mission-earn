import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface AdminSettings {
    noticeText: string;
    instagramLink: string;
    telegramGroupLink: string;
    telegramLink: string;
    gmailLink: string;
    telegramChannelLink: string;
    telegramMeetingGroupLink: string;
    footerAboutText: string;
    welcomeTitle: string;
    facebookLink: string;
    welcomeText: string;
    activationBannerLink: string;
    telegramPrivateSupportLink: string;
    activationBannerText: string;
}
export type Time = bigint;
export interface UserProfile {
    id: bigint;
    createdAt: Time;
    referralCount: bigint;
    email: string;
    phone: string;
    lastName: string;
    ownReferralCode: string;
    firstName: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    getAdminSettings(): Promise<AdminSettings>;
    getAllUsers(): Promise<Array<[bigint, UserProfile]>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getUserIdFromSessionToken(sessionToken: string): Promise<bigint>;
    getUserProfile(userId: bigint): Promise<UserProfile>;
    isCallerAdmin(): Promise<boolean>;
    isFirstUser(email: string): Promise<boolean>;
    login(email: string, passwordHash: string): Promise<[string, bigint]>;
    logout(sessionToken: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setAdminSettings(settings: AdminSettings): Promise<void>;
    signup(firstName: string, lastName: string, email: string, phone: string, passwordHash: string, referralCode: string): Promise<bigint>;
    validateReferralCode(referralCode: string): Promise<boolean>;
}
